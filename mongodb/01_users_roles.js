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

db.createUser({ user: "usr_superadmin", pwd: "CAMBIAR_PASSWORD_SUPERADMIN", roles: [{ role: "superadmin", db: "ecommerce_nosql" }] });
db.createUser({ user: "usr_admin", pwd: "CAMBIAR_PASSWORD_ADMIN", roles: [{ role: "admin", db: "ecommerce_nosql" }] });
db.createUser({ user: "usr_seller", pwd: "CAMBIAR_PASSWORD_SELLER", roles: [{ role: "seller", db: "ecommerce_nosql" }] });
db.createUser({ user: "usr_buyer", pwd: "CAMBIAR_PASSWORD_BUYER", roles: [{ role: "buyer", db: "ecommerce_nosql" }] });
db.createUser({ user: "usr_support", pwd: "CAMBIAR_PASSWORD_SUPPORT", roles: [{ role: "support", db: "ecommerce_nosql" }] });
db.createUser({ user: "usr_common", pwd: "CAMBIAR_PASSWORD_COMMON", roles: [{ role: "common", db: "ecommerce_nosql" }] });
db.createUser({ user: "usr_guest", pwd: "CAMBIAR_PASSWORD_GUEST", roles: [{ role: "not_registered", db: "ecommerce_nosql" }] });
