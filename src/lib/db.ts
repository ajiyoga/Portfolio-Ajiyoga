import mysql from "mysql2/promise";

const isLocalHost =
  process.env.DB_HOST === "localhost" || process.env.DB_HOST === "127.0.0.1";

const globalForDb = globalThis as unknown as {
  mysqlPool?: mysql.Pool;
};

const pool =
  globalForDb.mysqlPool ??
  mysql.createPool({
    host: process.env.DB_HOST || "127.0.0.1",
    port: Number(process.env.DB_PORT || (isLocalHost ? 3306 : 4000)),
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    database: process.env.DB_NAME || "portfolio",
    ssl: isLocalHost
      ? undefined
      : {
          minVersion: "TLSv1.2",
          rejectUnauthorized: true,
        },
    waitForConnections: true,
    connectionLimit: 5,
    maxIdle: 5,
    enableKeepAlive: true,
  });

if (process.env.NODE_ENV !== "production") {
  globalForDb.mysqlPool = pool;
}

export default pool;
