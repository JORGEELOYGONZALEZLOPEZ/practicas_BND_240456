db = db.getSiblingDB('ecommerce_nosql');

db.createRole({
  role: "superadmin",
  privileges: [{ resource: { db: "ecommerce_nosql", collection: "" }, actions: ["find", "insert", "update", "remove", "createCollection", "dropCollection", "createIndex", "dropIndex", "viewUser", "viewRole"] }],
  roles: [{ role: "readWrite", db: "ecommerce_nosql" }]
});

db.createRole({
  role: "admin",
  privileges: [{ resource: { db: "ecommerce_nosql", collection: "" }, actions: ["find", "insert", "update", "remove", "createIndex"] }],
  roles: []
});

db.createRole({
  role: "seller",
  privileges: [
    { resource: { db: "ecommerce_nosql", collection: "col_shipment_tracking" }, actions: ["find", "insert", "update"] },
    { resource: { db: "ecommerce_nosql", collection: "col_products_reviews" }, actions: ["find"] }
  ],
  roles: []
});

db.createRole({
  role: "buyer",
  privileges: [
    { resource: { db: "ecommerce_nosql", collection: "col_users_adress" }, actions: ["find", "insert", "update", "remove"] },
    { resource: { db: "ecommerce_nosql", collection: "col_products_reviews" }, actions: ["find", "insert"] },
    { resource: { db: "ecommerce_nosql", collection: "col_shipment_tracking" }, actions: ["find"] }
  ],
  roles: []
});

db.createRole({
  role: "support",
  privileges: [
    { resource: { db: "ecommerce_nosql", collection: "col_shipment_tracking" }, actions: ["find", "update"] },
    { resource: { db: "ecommerce_nosql", collection: "col_users_adress" }, actions: ["find"] },
    { resource: { db: "ecommerce_nosql", collection: "col_logs" }, actions: ["find"] }
  ],
  roles: []
});

db.createRole({
  role: "common",
  privileges: [
    { resource: { db: "ecommerce_nosql", collection: "col_products_reviews" }, actions: ["find"] },
    { resource: { db: "ecommerce_nosql", collection: "col_users_adress" }, actions: ["find"] }
  ],
  roles: []
});

db.createRole({
  role: "not_registered",
  privileges: [
    { resource: { db: "ecommerce_nosql", collection: "col_products_reviews" }, actions: ["find"] }
  ],
  roles: []
});

db.createUser({ user: "usr_superadmin", pwd: "PasswordSuper123", roles: [{ role: "superadmin", db: "ecommerce_nosql" }] });
db.createUser({ user: "usr_admin", pwd: "PasswordAdmin123", roles: [{ role: "admin", db: "ecommerce_nosql" }] });
db.createUser({ user: "usr_seller", pwd: "PasswordSeller123", roles: [{ role: "seller", db: "ecommerce_nosql" }] });
db.createUser({ user: "usr_buyer", pwd: "PasswordBuyer123", roles: [{ role: "buyer", db: "ecommerce_nosql" }] });
db.createUser({ user: "usr_support", pwd: "PasswordSupport123", roles: [{ role: "support", db: "ecommerce_nosql" }] });
db.createUser({ user: "usr_common", pwd: "PasswordCommon123", roles: [{ role: "common", db: "ecommerce_nosql" }] });
db.createUser({ user: "usr_guest", pwd: "PasswordGuest123", roles: [{ role: "not_registered", db: "ecommerce_nosql" }] });
    { resource: { db: "ecommerce_nosql", collection: "col_products_reviews" }, actions: ["find"] }
  ],
  roles: []
});

db.createUser({ user: "usr_superadmin", pwd: "PasswordSuper123", roles: [{ role: "superadmin", db: "ecommerce_nosql" }] });
db.createUser({ user: "usr_admin", pwd: "PasswordAdmin123", roles: [{ role: "admin", db: "ecommerce_nosql" }] });
db.createUser({ user: "usr_seller", pwd: "PasswordSeller123", roles: [{ role: "seller", db: "ecommerce_nosql" }] });
db.createUser({ user: "usr_buyer", pwd: "PasswordBuyer123", roles: [{ role: "buyer", db: "ecommerce_nosql" }] });
db.createUser({ user: "usr_support", pwd: "PasswordSupport123", roles: [{ role: "support", db: "ecommerce_nosql" }] });
db.createUser({ user: "usr_common", pwd: "PasswordCommon123", roles: [{ role: "common", db: "ecommerce_nosql" }] });
db.createUser({ user: "usr_guest", pwd: "PasswordGuest123", roles: [{ role: "not_registered", db: "ecommerce_nosql" }] });
