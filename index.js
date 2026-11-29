const path = require("node:path");
const express = require("express");
const session = require("express-session");
const passport = require("passport");
const LocalStrategy = require('passport-local').Strategy;
const bcrypt = require("bcryptjs");
const { body, validationResult } = require('express-validator');

process.loadEnvFile(path.resolve(__dirname, ".env"))
const pool = require("./db/pool")

const app = express();
app.set("views", path.join(__dirname, "views"));
app.set("view engine", "ejs");

app.use(session({ secret: process.env.SESSION_SECRET, resave: false, saveUninitialized: false }));
app.use(passport.session());
app.use(express.urlencoded({ extended: false }));

passport.use(
  new LocalStrategy(async (username, password, done) => {
    try {
        const { rows } = await pool.query("SELECT * FROM users WHERE username = $1", [username]);
        const user = rows[0];

        if (!user) {
            return done(null, false, { message: "Incorrect username" });
        }

        const match = await bcrypt.compare(password, user.password);
        if (!match) {
            // passwords do not match!
            return done(null, false, { message: "Incorrect password" });
        }
        return done(null, user);
    } catch(err) {
      return done(err);
    }
  })
);

passport.serializeUser((user, done) => {
    done(null, user.id);
});

passport.deserializeUser(async (id, done) => {
    try {
        const { rows } = await pool.query(
            "SELECT id, first_name, last_name, username FROM users WHERE id = $1", [id]);
        const user = rows[0];
        done(null, user);
    } catch(err) {
        done(err);
    }
});

app.post(
  "/login",
  passport.authenticate("local", {
    successRedirect: "/",
    failureRedirect: "/",
    failureMessage: true,
  })
);

app.get("/", (req, res) => {
    res.render("index", { user: req.user });
});

app.get("/signup", (req, res) => res.render("signup"));

app.post("/signup", 
    body("username").trim().notEmpty().withMessage("username is required.").escape(),
    body("username").custom(async (value, { req }) => {
        const result = await pool.query(
            `SELECT EXISTS (SELECT 1 FROM users WHERE username = $1) AS "exists"`, 
            [req.body.username]);
        const exists = result.rows[0].exists;
        if (exists) {
            throw new Error("username has already been taken.");
        }
        return true;
    }),
    body("firstName").trim().notEmpty().withMessage("first name is required.").escape(),
    body("lastName").trim().notEmpty().withMessage("last name is required.").escape(),
    body("password").trim().notEmpty().withMessage("password is required."),
    body("confirmPassword").trim().notEmpty().withMessage("confirm password is required."),
    body("confirmPassword").custom((value, { req }) => {
        if (value !== req.body.password) {
            throw new Error("password confirmation does not match password.");
        }
        return true;
    }),
    async (req, res, next) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).render("signup", {
                errors: errors.array(),
                firstName: req.body.firstName,
                lastName: req.body.lastName,
                username: req.body.username
            });
        }
        
        try {
            const hashedPassword = await bcrypt.hash(req.body.password, 10);
            await pool.query(
                "INSERT INTO users (first_name, last_name, username, password) VALUES ($1, $2, $3, $4)", [
                req.body.firstName,
                req.body.lastName,
                req.body.username,
                hashedPassword,
            ]);
            res.redirect("/");
        } catch(err) {
            console.error(err);
            next(err);
        }
});

app.get("/logout", (req, res, next) => {
    req.logout((err) => {
        if (err) {
            return next(err);
        }
        res.redirect("/");
    });
});

const PORT = process.env.APP_PORT;
app.listen(PORT, (error) => {
    if (error) {
        throw error;
    }
    console.log(`app listening on port ${PORT}!`);
});
