db = db.getSiblingDB('ecommerce_nosql');

// Vista 1: Reseñas destacadas (4 o 5 estrellas)
db.createView("vw_top_reviews", "col_products_reviews", [
  { $match: { rating: { $gte: 4 } } }
]);

// Vista 2: Envíos activos (pendientes de entrega)
db.createView("vw_active_shipments", "col_shipment_tracking", [
  { $match: { estatus: { $ne: "ENTREGADO" } } }
]);

// Vista 3: Promedio de calificación y total de reseñas por producto
db.createView("vw_avg_rating_product", "col_products_reviews", [
  { $group: { _id: "$product_id", promedio_rating: { $avg: "$rating" }, total_resenas: { $sum: 1 } } }
]);

// Vista 4: Direcciones principales de usuarios
db.createView("vw_primary_addresses", "col_users_adress", [
  { $match: { principal: true } }
]);

// Vista 5: Auditoría de operaciones exitosas en logs
db.createView("vw_audit_logs_success", "col_logs", [
  { $match: { estado: "SUCCESS" } }
]);
