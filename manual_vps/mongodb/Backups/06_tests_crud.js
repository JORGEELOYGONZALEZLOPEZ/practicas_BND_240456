db = db.getSiblingDB('ecommerce_nosql');

const testDoc = {
  user_id: NumberInt(4),
  calle: "Calle Prueba Temporal #999",
  ciudad: "Xicotepec",
  codigo_postal: "73080",
  principal: false
};

const ins = db.col_users_adress.insertOne(testDoc);
db.col_logs.insertOne({
  fecha_hora: new Date(),
  operacion: "CREATE",
  usuario: "usr_buyer",
  rol: "buyer",
  ip: "127.0.0.1",
  coleccion: "col_users_adress",
  documento_id: ins.insertedId,
  descripcion: "Prueba CRUD inicial: inserción de dirección",
  estado: "SUCCESS"
});

db.col_users_adress.updateOne({ _id: ins.insertedId }, { $set: { calle: "Calle Actualizada #1000" } });
db.col_users_adress.deleteOne({ _id: ins.insertedId });
