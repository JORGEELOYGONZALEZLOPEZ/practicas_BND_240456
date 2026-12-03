db = db.getSiblingDB('ecommerce_nosql');

db.createCollection("col_users_adress", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["user_id", "calle", "ciudad", "codigo_postal"],
      properties: {
        user_id: { bsonType: "int" },
        calle: { bsonType: "string" },
        ciudad: { bsonType: "string" },
        codigo_postal: { bsonType: "string", pattern: "^[0-9]{5}$" }
      }
    }
  }
});

db.createCollection("col_products_reviews", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["product_id", "user_id", "rating", "comment"],
      properties: {
        product_id: { bsonType: "int" },
        user_id: { bsonType: "int" },
        rating: { bsonType: "int", minimum: 1, maximum: 5 },
        comment: { bsonType: "string" }
      }
    }
  }
});

db.createCollection("col_shipment_tracking", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["order_id", "guia", "estatus"],
      properties: {
        order_id: { bsonType: "int" },
        guia: { bsonType: "string" },
        estatus: { enum: ["PREPARANDO", "EN_TRANSITO", "ENTREGADO"] }
      }
    }
  }
});

db.createCollection("col_logs");
