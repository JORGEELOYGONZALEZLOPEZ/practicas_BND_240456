db = db.getSiblingDB('ecommerce_nosql');

// 1. Índice compuesto para buscar reseñas de un producto ordenadas por calificación
db.col_products_reviews.createIndex({ product_id: 1, rating: -1 });

// 2. Índice simple para consultar direcciones de un usuario específico
db.col_users_adress.createIndex({ user_id: 1 });

// 3. Índice único para rastreo rápido por número de guía sin duplicados
db.col_shipment_tracking.createIndex({ guia: 1 }, { unique: true });

// 4. Índice por fecha descendente en logs para auditoría reciente
db.col_logs.createIndex({ fecha_hora: -1 });
