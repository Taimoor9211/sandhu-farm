import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { tenantPlugin } from "../utils/tenant.js";

export const ROLES = ["owner", "manager", "viewer"];

const schema = new mongoose.Schema(
  {
    farmId: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true, unique: true },
    phone: { type: String, trim: true },
    role: { type: String, enum: ROLES, default: "manager" },
    active: { type: Boolean, default: true },
    avatar: { type: String, maxlength: 500_000, select: false },
    passwordHash: { type: String, select: false },
    loginFails: { type: Number, default: 0, select: false },
    lockUntil: { type: Date, select: false },
    // the lock-screen PIN: a bcrypt hash, and wrong tries in a row
    pinHash: { type: String, select: false },
    hasPin: { type: Boolean, default: false },
    pinFails: { type: Number, default: 0, select: false },
    lastLoginAt: Date,
  },
  { timestamps: true },
);
schema.plugin(tenantPlugin);

schema.methods.setPassword = async function (plain) {
  this.passwordHash = await bcrypt.hash(plain, 12);
};
schema.methods.checkPassword = function (plain) {
  return this.passwordHash ? bcrypt.compare(plain, this.passwordHash) : Promise.resolve(false);
};
schema.methods.setPin = async function (pin) {
  this.pinHash = pin ? await bcrypt.hash(pin, 10) : undefined;
  this.hasPin = Boolean(pin);
  this.pinFails = 0;
};
schema.methods.checkPin = function (pin) {
  return this.pinHash ? bcrypt.compare(pin, this.pinHash) : Promise.resolve(false);
};
schema.methods.toPublic = function () {
  return { id: this._id, farmId: this.farmId, name: this.name, email: this.email, phone: this.phone, role: this.role, active: this.active, hasPin: this.hasPin, lastLoginAt: this.lastLoginAt, ...(this.avatar ? { avatar: this.avatar } : {}) };
};

export const User = mongoose.model("User", schema);
