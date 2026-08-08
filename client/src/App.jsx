import { BarChart3, CalendarDays, Clapperboard, CreditCard, LayoutDashboard, Lock, LogOut, ShieldCheck, Ticket, UserCog, Users } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { api } from "./api";

const blankMovie = { title: "", slug: "", synopsis: "", genre: "", language: "English", durationMinutes: 120, rating: "PG", posterUrl: "", status: "now_showing" };

function App() {
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem("user") || "null"));
  const [view, setView] = useState("home");
  const [toast, setToast] = useState("");

  function notify(message) {
    setToast(message);
    setTimeout(() => setToast(""), 2600);
  }

  function logout() {
    localStorage.clear();
    setUser(null);
    setView("home");
  }

  return (
    <div>
      <nav className="topbar">
        <button className="brand" onClick={() => setView("home")}>
          <Clapperboard size={24} /> Cinemax
        </button>
        <div className="navlinks">
          <button onClick={() => setView("movies")}>Movies</button>
          {user && <button onClick={() => setView("dashboard")}>Dashboard</button>}
          {!user ? <button className="primary" onClick={() => setView("login")}>Sign in</button> : <button className="ghost" onClick={logout}><LogOut size={16} /> Logout</button>}
        </div>
      </nav>
      {toast && <div className="toast">{toast}</div>}
      {view === "home" && <Landing setView={setView} />}
      {view === "login" && <Auth setUser={setUser} setView={setView} notify={notify} />}
      {view === "movies" && <MovieBrowser user={user} notify={notify} setView={setView} />}
      {view === "dashboard" && (user ? <Dashboard user={user} notify={notify} /> : <Auth setUser={setUser} setView={setView} notify={notify} />)}
    </div>
  );
}

function Landing({ setView }) {
  return (
    <main>
      <section className="hero">
        <div className="heroCopy">
          <span className="eyebrow"><ShieldCheck size={16} /> Secure cinema booking</span>
          <h1>Cinemax</h1>
          <p>Browse current films, reserve precise seats, manage counter sales, and run cinema operations from one polished MERN application.</p>
          <div className="heroActions">
            <button className="primary" onClick={() => setView("movies")}><Ticket size={18} /> Book tickets</button>
            <button onClick={() => setView("login")}><Lock size={18} /> Staff access</button>
          </div>
        </div>
      </section>
      <section className="featureBand">
        {[
          ["Customers", "Seat selection, booking history, cancellation, and secure account access."],
          ["Receptionists", "Counter bookings, check-ins, customer lookup, and payment capture."],
          ["Admins", "Movies, showtimes, users, settings, reports, and audit logs."]
        ].map(([title, text]) => <article className="feature" key={title}><h3>{title}</h3><p>{text}</p></article>)}
      </section>
    </main>
  );
}

function Auth({ setUser, setView, notify }) {
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ name: "", email: "", password: "", phone: "" });

  async function submit(e) {
    e.preventDefault();
    const data = await api(`/auth/${mode === "login" ? "login" : "register"}`, { method: "POST", body: JSON.stringify(form) });
    localStorage.setItem("token", data.token);
    localStorage.setItem("refreshToken", data.refreshToken || "");
    localStorage.setItem("user", JSON.stringify(data.user));
    setUser(data.user);
    setView("dashboard");
    notify("Welcome to Cinemax");
  }

  return (
    <section className="authPanel">
      <form className="card form" onSubmit={submit}>
        <h2>{mode === "login" ? "Sign in" : "Create customer account"}</h2>
        {mode === "register" && <input placeholder="Full name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />}
        <input placeholder="Email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
        {mode === "register" && <input placeholder="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />}
        <input placeholder="Password" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
        <button className="primary">{mode === "login" ? "Sign in" : "Register"}</button>
        <button type="button" className="link" onClick={() => setMode(mode === "login" ? "register" : "login")}>{mode === "login" ? "Create an account" : "I already have an account"}</button>
      </form>
    </section>
  );
}

function MovieBrowser({ user, notify, setView }) {
  const [movies, setMovies] = useState([]);
  const [showtimes, setShowtimes] = useState([]);
  const [selected, setSelected] = useState(null);
  const [seats, setSeats] = useState([]);

  useEffect(() => { api("/movies?status=now_showing").then(setMovies).catch((e) => notify(e.message)); }, []);
  useEffect(() => { api("/showtimes").then(setShowtimes).catch(() => {}); }, []);

  async function book(showtime) {
    if (!user) return setView("login");
    if (!seats.length) return notify("Pick at least one seat");
    await api("/bookings", { method: "POST", body: JSON.stringify({ showtime: showtime._id, seats, paymentMethod: "online" }) });
    notify("Booking confirmed");
    setSeats([]);
    setSelected(null);
    setShowtimes(await api("/showtimes"));
  }

  return (
    <main className="page">
      <h2>Now showing</h2>
      <div className="movieGrid">
        {movies.map((movie) => (
          <article className="movieCard" key={movie._id}>
            <img src={movie.posterUrl} alt={movie.title} />
            <div><h3>{movie.title}</h3><p>{movie.genre?.join(" / ")} • {movie.durationMinutes} min</p></div>
            <button onClick={() => setSelected(movie)}>View shows</button>
          </article>
        ))}
      </div>
      {selected && <section className="drawer">
        <h2>{selected.title}</h2>
        <p>{selected.synopsis}</p>
        {showtimes.filter((s) => s.movie?._id === selected._id).map((show) => (
          <div className="showBlock" key={show._id}>
            <strong>{new Date(show.startsAt).toLocaleString()} • {show.screen} • LKR {show.basePrice}</strong>
            <SeatPicker show={show} selected={seats} setSelected={setSeats} />
            <button className="primary" onClick={() => book(show)}><CreditCard size={16} /> Pay and book</button>
          </div>
        ))}
      </section>}
    </main>
  );
}

function SeatPicker({ show, selected, setSelected }) {
  return (
    <div className="seatMap">
      {show.seats?.map((seat) => {
        const active = selected.includes(seat.seatNo);
        return <button key={seat.seatNo} disabled={seat.status !== "available"} className={active ? "seat active" : `seat ${seat.status}`} onClick={() => setSelected(active ? selected.filter((s) => s !== seat.seatNo) : [...selected, seat.seatNo])}>{seat.seatNo}</button>;
      })}
    </div>
  );
}

function Dashboard({ user, notify }) {
  if (user.role === "admin") return <AdminDashboard notify={notify} />;
  if (user.role === "receptionist") return <ReceptionDashboard notify={notify} />;
  return <CustomerDashboard notify={notify} />;
}

function Shell({ title, icon, children }) {
  const Icon = icon;
  return <main className="dashboard"><header><h2><Icon size={26} /> {title}</h2></header>{children}</main>;
}

function CustomerDashboard({ notify }) {
  const [bookings, setBookings] = useState([]);
  const load = () => api("/bookings").then(setBookings).catch((e) => notify(e.message));
  useEffect(load, []);
  async function cancel(id) {
    await api(`/bookings/${id}/cancel`, { method: "PATCH" });
    notify("Booking cancelled");
    load();
  }
  return <Shell title="Customer Dashboard" icon={LayoutDashboard}><BookingTable bookings={bookings} action={(b) => b.status !== "cancelled" && <button onClick={() => cancel(b._id)}>Cancel</button>} /></Shell>;
}

function ReceptionDashboard({ notify }) {
  const [bookings, setBookings] = useState([]);
  const load = () => api("/bookings").then(setBookings).catch((e) => notify(e.message));
  useEffect(load, []);
  async function checkIn(id) {
    await api(`/bookings/${id}/check-in`, { method: "PATCH" });
    notify("Guest checked in");
    load();
  }
  return <Shell title="Receptionist Dashboard" icon={Ticket}><QuickCounterBooking notify={notify} onDone={load} /><BookingTable bookings={bookings} action={(b) => <button onClick={() => checkIn(b._id)}>Check in</button>} /></Shell>;
}

function AdminDashboard({ notify }) {
  const [stats, setStats] = useState({});
  const [movies, setMovies] = useState([]);
  const [showtimes, setShowtimes] = useState([]);
  const [users, setUsers] = useState([]);
  const [logs, setLogs] = useState([]);
  const load = () => Promise.all([api("/admin/stats").then(setStats), api("/movies").then(setMovies), api("/showtimes").then(setShowtimes), api("/users").then(setUsers), api("/admin/audit-logs").then(setLogs)]).catch((e) => notify(e.message));
  useEffect(load, []);
  return (
    <Shell title="Admin Dashboard" icon={BarChart3}>
      <div className="stats">{Object.entries(stats).map(([k, v]) => <div className="stat" key={k}><span>{k}</span><strong>{v}</strong></div>)}</div>
      <MovieCrud movies={movies} reload={load} notify={notify} />
      <ShowtimeCrud movies={movies} showtimes={showtimes} reload={load} notify={notify} />
      <UserCrud users={users} reload={load} notify={notify} />
      <section className="panel"><h3>Audit logs</h3>{logs.slice(0, 12).map((log) => <p key={log._id}>{log.action} by {log.actor?.email || "system"} at {new Date(log.createdAt).toLocaleString()}</p>)}</section>
    </Shell>
  );
}

function QuickCounterBooking({ notify, onDone }) {
  const [showtimes, setShowtimes] = useState([]);
  const [selectedShow, setSelectedShow] = useState("");
  const [seats, setSeats] = useState([]);
  useEffect(() => { api("/showtimes").then(setShowtimes); }, []);
  const show = showtimes.find((s) => s._id === selectedShow);
  async function submit() {
    await api("/bookings", { method: "POST", body: JSON.stringify({ showtime: selectedShow, seats, paymentMethod: "cash" }) });
    notify("Counter booking created");
    setSeats([]);
    onDone();
  }
  return <section className="panel"><h3>Counter booking</h3><select onChange={(e) => setSelectedShow(e.target.value)} value={selectedShow}><option value="">Select show</option>{showtimes.map((s) => <option key={s._id} value={s._id}>{s.movie?.title} - {new Date(s.startsAt).toLocaleString()}</option>)}</select>{show && <SeatPicker show={show} selected={seats} setSelected={setSeats} />}<button className="primary" onClick={submit}>Create booking</button></section>;
}

function MovieCrud({ movies, reload, notify }) {
  const [form, setForm] = useState(blankMovie);
  async function save(e) {
    e.preventDefault();
    const payload = { ...form, genre: form.genre.split(",").map((x) => x.trim()).filter(Boolean), durationMinutes: Number(form.durationMinutes) };
    await api("/movies", { method: "POST", body: JSON.stringify(payload) });
    setForm(blankMovie);
    notify("Movie created");
    reload();
  }
  async function archive(id) {
    await api(`/movies/${id}`, { method: "DELETE" });
    notify("Movie archived");
    reload();
  }
  return <section className="panel"><h3><Clapperboard size={18} /> Movie CRUD</h3><form className="gridForm" onSubmit={save}>{Object.keys(blankMovie).map((key) => <input key={key} placeholder={key} value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} />)}<button className="primary">Create movie</button></form><DataList rows={movies} fields={["title", "language", "status"]} action={(m) => <button onClick={() => archive(m._id)}>Archive</button>} /></section>;
}

function ShowtimeCrud({ movies, showtimes, reload, notify }) {
  const [form, setForm] = useState({ movie: "", screen: "Screen 1", startsAt: "", endsAt: "", basePrice: 1500 });
  async function save(e) {
    e.preventDefault();
    await api("/showtimes", { method: "POST", body: JSON.stringify({ ...form, basePrice: Number(form.basePrice) }) });
    notify("Showtime created");
    setForm({ movie: "", screen: "Screen 1", startsAt: "", endsAt: "", basePrice: 1500 });
    reload();
  }
  async function cancel(id) {
    await api(`/showtimes/${id}`, { method: "DELETE" });
    notify("Showtime cancelled");
    reload();
  }
  return (
    <section className="panel">
      <h3><CalendarDays size={18} /> Showtime CRUD</h3>
      <form className="gridForm" onSubmit={save}>
        <select value={form.movie} onChange={(e) => setForm({ ...form, movie: e.target.value })} required><option value="">Movie</option>{movies.map((movie) => <option key={movie._id} value={movie._id}>{movie.title}</option>)}</select>
        <input placeholder="Screen" value={form.screen} onChange={(e) => setForm({ ...form, screen: e.target.value })} required />
        <input type="datetime-local" value={form.startsAt} onChange={(e) => setForm({ ...form, startsAt: e.target.value })} required />
        <input type="datetime-local" value={form.endsAt} onChange={(e) => setForm({ ...form, endsAt: e.target.value })} required />
        <input type="number" placeholder="Base price" value={form.basePrice} onChange={(e) => setForm({ ...form, basePrice: e.target.value })} required />
        <button className="primary">Create showtime</button>
      </form>
      <DataList rows={showtimes} fields={["screen", "status", "basePrice"]} decorate={(s) => `${s.movie?.title || ""} • ${new Date(s.startsAt).toLocaleString()}`} action={(s) => <button onClick={() => cancel(s._id)}>Cancel</button>} />
    </section>
  );
}

function UserCrud({ users, reload, notify }) {
  const [form, setForm] = useState({ name: "", email: "", password: "User@12345", role: "customer" });
  async function create(e) {
    e.preventDefault();
    await api("/users", { method: "POST", body: JSON.stringify(form) });
    notify("User created");
    setForm({ name: "", email: "", password: "User@12345", role: "customer" });
    reload();
  }
  async function promote(user, role) {
    await api(`/users/${user._id}`, { method: "PUT", body: JSON.stringify({ name: user.name, role, status: user.status }) });
    notify("User role updated");
    reload();
  }
  async function block(id) {
    await api(`/users/${id}`, { method: "DELETE" });
    notify("User blocked");
    reload();
  }
  return <section className="panel"><h3><Users size={18} /> User CRUD</h3><form className="gridForm" onSubmit={create}><input placeholder="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /><input placeholder="Email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required /><input placeholder="Password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required /><select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}><option value="customer">Customer</option><option value="receptionist">Receptionist</option><option value="admin">Admin</option></select><button className="primary">Create user</button></form><DataList rows={users} fields={["name", "email", "role", "status"]} action={(u) => <div className="rowActions"><select value={u.role} onChange={(e) => promote(u, e.target.value)}><option value="customer">Customer</option><option value="receptionist">Receptionist</option><option value="admin">Admin</option></select><button onClick={() => block(u._id)}>Block</button></div>} /></section>;
}

function BookingTable({ bookings, action }) {
  return <section className="panel"><h3><CalendarDays size={18} /> Bookings</h3><DataList rows={bookings} fields={["bookingCode", "status", "paymentStatus", "total"]} decorate={(b) => `${b.showtime?.movie?.title || ""} • ${b.seats?.join(", ")}`} action={action} /></section>;
}

function DataList({ rows, fields, action, decorate }) {
  return <div className="dataList">{rows.map((row) => <article key={row._id} className="dataRow"><div>{fields.map((field) => <span key={field}><b>{field}</b>{String(row[field] ?? "")}</span>)}{decorate && <small>{decorate(row)}</small>}</div>{action?.(row)}</article>)}</div>;
}

export default App;
