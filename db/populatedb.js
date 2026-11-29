#! /usr/bin/env node

const { Client } = require("pg");

const path = require("node:path");
process.loadEnvFile(path.resolve(__dirname, "../.env"));

const SQL = `
CREATE TABLE IF NOT EXISTS users (
   id INTEGER PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
   first_name VARCHAR ( 255 ) NOT NULL,
   last_name VARCHAR ( 255 ) NOT NULL,
   username VARCHAR ( 255 ) NOT NULL,
   password VARCHAR ( 255 ) NOT NULL,
   is_member BOOLEAN NOT NULL DEFAULT FALSE,
   is_admin BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
    title VARCHAR ( 50 ) NOT NULL,
    added TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    text TEXT NOT NULL,
    user_id INT REFERENCES users(id)
);
`;

async function main() {
    try {
        console.log("connecting...");
        const client = new Client({
            connectionString: `postgresql://${process.env.DB_USER}:${process.env.DB_PASSWORD}@${process.env.DB_HOST}:${process.env.DB_PORT}/${process.env.DB_NAME}`,
        });
        await client.connect();
        
        console.log("seeding...");
        await client.query(SQL);
        await client.end();
        console.log("done");
    } catch(err) {
        console.error(err)
    }
}

main();
