db = db.getSiblingDB('ecommerce_nosql');

const userIds = [4, 6, 7, 8, 9, 10, 13, 14, 16, 17];
const productIds = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const ciudades = ["Xicotepec", "Puebla", "CDMX", "Monterrey", "Guadalajara", "Querétaro", "Tijuana", "Mérida", "Toluca", "León"];
const estatusList = ["PREPARANDO", "EN_TRANSITO", "ENTREGADO", "EN_TRANSITO", "ENTREGADO", "PREPARANDO", "ENTREGADO", "EN_TRANSITO", "ENTREGADO", "PREPARANDO"];

db.col_users_adress.insertMany(userIds.map((uid, i) => ({
  user_id: NumberInt(uid),
  calle: `Av. Principal #${100 + i}`,
  ciudad: ciudades[i],
  codigo_postal: `7308${i}`,
  principal: i % 2 === 0
})));

db.col_products_reviews.insertMany(productIds.map((pid, i) => ({
  product_id: NumberInt(pid),
  user_id: NumberInt(userIds[i]),
  rating: NumberInt((i % 5) + 1),
  comment: `Excelente calidad y entrega puntual del producto #${pid}`,
  created_at: new Date()
})));

db.col_shipment_tracking.insertMany(productIds.map((oid, i) => ({
  order_id: NumberInt(oid),
  guia: `GUIA-MX-202600${oid}`,
  paqueteria: i % 2 === 0 ? "DHL" : "Estafeta",
  estatus: estatusList[i],
  ultima_actualizacion: new Date()
})));

db.col_logs.insertOne({
  fecha_hora: new Date(),
  operacion: "SEED_INIT",
  usuario: "superadmin_root",
  rol: "superadmin",
  ip: "127.0.0.1",
  coleccion: "all",
  descripcion: "Carga inicial de 10 documentos por colección vinculados a SQL",
  estado: "SUCCESS"
});
