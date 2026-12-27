import mongoose from "mongoose";

/** The farm's own details. There is only ever one of these. */
const schema = new mongoose.Schema(
  {
    key: { type: String, default: "farm", unique: true },
    farmName: { type: String, default: "Sandhu Farm" },
    ownerName: String,
    phone: String,
    address: String,
    currency: { type: String, default: "Rs" },
  },
  { timestamps: true },
);

export const Setting = mongoose.model("Setting", schema);
