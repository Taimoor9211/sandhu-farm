import mongoose from "mongoose";

/** Someone the farm pays every month: munshi, chowkidar, tractor driver, labour. */
const schema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    phone: { type: String, trim: true },
    cnic: { type: String, trim: true },
    role: { type: String, trim: true, default: "Labour" },
    salary: { type: Number, min: 0, default: 0 },
    joined: { type: String },
    active: { type: Boolean, default: true },
    note: { type: String, trim: true, maxlength: 300 },
  },
  { timestamps: true },
);

export const Worker = mongoose.model("Worker", schema);
