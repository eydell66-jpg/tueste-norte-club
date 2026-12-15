INSERT INTO planes (id, nombre, descripcion, precio_mensual, gramos_mes) VALUES
  (1, 'Descubrimiento', 'Un origen distinto cada mes', 14.9, 250),
  (2, 'Cafetero serio', 'Dos orígenes al mes, tueste a elegir', 26.9, 500);

INSERT INTO clientes (id, nombre, email, plan_id, fecha_alta) VALUES
  (1, 'Ana Ferreiro', 'ana@ejemplo.com', 1, unixepoch());

INSERT INTO pedidos (id, cliente_id, cafe, mes, estado) VALUES
  (1, 1, 'Etiopía Yirgacheffe', '2026-08', 'pendiente');