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
            "SELECT id, first_name, last_name, username, is_member, is_admin FROM users WHERE id = $1", [id]);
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
    failureRedirect: "/login",
    failureMessage: true,
  })
);

app.get("/", async (req, res) => {
    if (!req.user) {
        return res.render("login")
    }

    const sqlQuery = `
    SELECT 
        m.id, 
        m.title, 
        m.added, 
        m.text,
        u.username
    FROM messages m INNER JOIN users u
    ON m.user_id = u.id`
    const { rows } = await pool.query(sqlQuery);

    res.render("index", { user: req.user, messages: rows });
});

app.get("/login", (req, res) => {
    res.render("login");
});

app.get("/signup", (req, res) => {
    res.render("signup");
});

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

app.get("/admin", (req, res) => {
    res.render("admin");
});

app.post("/admin", 
    body("passcode").trim().notEmpty().withMessage("passcode is required.").escape(),
    body("passcode").custom(async (value, { req }) => {
        if (value !== process.env.ADMIN_PASSCODE) {
            throw new Error("incorrect passcode.")
        }
        await pool.query("UPDATE users SET is_admin = true WHERE id = $1", [req.user.id]);
        return true;
    }),
    (req, res) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).render("admin", {
                errors: errors.array(),
                passcode: req.body.passcode
            });
        }
        res.redirect("/");
    }
);

app.get("/join", (req, res) => {
    res.render("join");
});

app.post("/join", 
    body("passcode").trim().notEmpty().withMessage("passcode is required.").escape(),
    body("passcode").custom(async (value, { req }) => {
        if (value !== process.env.MEMBERSHIP_PASSCODE) {
            throw new Error("incorrect passcode.")
        }
        await pool.query("UPDATE users SET is_member = true WHERE id = $1", [req.user.id]);
        return true;
    }),
    (req, res) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).render("join", {
                errors: errors.array(),
                passcode: req.body.passcode
            });
        }
        res.redirect("/");
    }
);

app.get("/message", (req, res) => { 
    if (!req.user) {
        return res.redirect("/login")
    }
    res.render("message");
});

app.post("/message", 
    body("title").trim().notEmpty().withMessage("title is required.").escape(),
    body("text").trim().notEmpty().withMessage("text is required.").escape(),
    async (req, res) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).render("message", {
                errors: errors.array(),
                title: req.body.title,
                text: req.body.text
            });
        }
        const title = req.body.title;
        const text = req.body.text;
        const userId = req.user.id;
        await pool.query("INSERT INTO messages (title, text, user_id) VALUES($1, $2, $3);", [title, text, userId]);

        res.redirect("/");
    }
);

// semantically speaking this should be a delete request handler but 
// forms in html dont support that so this is a workaround. post that does a delete
app.post("/message/:id", async (req, res) => {
    const { id } = req.params;
    await pool.query("DELETE FROM messages WHERE id = $1", [id]);
    res.redirect("/");
});

const PORT = process.env.APP_PORT;
app.listen(PORT, (error) => {
    if (error) {
        throw error;
    }
    console.log(`app listening on port ${PORT}!`);
});
