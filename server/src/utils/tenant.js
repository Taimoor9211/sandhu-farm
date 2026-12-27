import { AsyncLocalStorage } from "node:async_hooks";

const tenant = new AsyncLocalStorage();

export function inTenant(farmId, callback) {
  return tenant.run(farmId, callback);
}

export function tenantPlugin(schema) {
  const scopeQuery = function () {
    const farmId = tenant.getStore();
    if (farmId) this.where({ farmId });
  };

  schema.pre(["countDocuments", "deleteMany", "deleteOne", "distinct", "find", "findOne", "findOneAndDelete", "findOneAndReplace", "findOneAndUpdate", "replaceOne", "updateMany", "updateOne"], scopeQuery);
  schema.pre("aggregate", function () {
    const farmId = tenant.getStore();
    if (farmId) this.pipeline().unshift({ $match: { farmId } });
  });
  schema.pre("validate", function () {
    const farmId = tenant.getStore();
    if (farmId) this.farmId = farmId;
  });
  schema.pre("insertMany", function (docs) {
    const farmId = tenant.getStore();
    if (farmId) docs.forEach((doc) => (doc.farmId = farmId));
  });
}
