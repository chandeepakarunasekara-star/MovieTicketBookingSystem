export function createSeatMap(rows = 8, columns = 10) {
  const seats = [];
  for (let r = 0; r < rows; r += 1) {
    const row = String.fromCharCode(65 + r);
    for (let c = 1; c <= columns; c += 1) {
      const type = r < 2 ? "premium" : r === rows - 1 ? "vip" : "standard";
      seats.push({ seatNo: `${row}${c}`, type, status: "available" });
    }
  }
  return seats;
}
