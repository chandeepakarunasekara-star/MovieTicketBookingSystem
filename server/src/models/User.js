import bcrypt from "bcryptjs";
import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, trim: true },
    password: { type: String, required: true, minlength: 8, select: false },
    role: { type: String, enum: ["customer", "receptionist", "admin"], default: "customer" },
    status: { type: String, enum: ["active", "blocked"], default: "active" },
    failedLoginAttempts: { type: Number, default: 0 },
    lockedUntil: Date,
    lastLoginAt: Date
  },
  { timestamps: true }
);

userSchema.pre("save", async function hashPassword(next) {
  if (!this.isModified("password")) return next();
  const pepper = process.env.PASSWORD_PEPPER || "";
  this.password = await bcrypt.hash(`${this.password}${pepper}`, 12);
  next();
});

userSchema.methods.matchPassword = function matchPassword(password) {
  const pepper = process.env.PASSWORD_PEPPER || "";
  return bcrypt.compare(`${password}${pepper}`, this.password);
};

export default mongoose.model("User", userSchema);
