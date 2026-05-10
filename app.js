require("dotenv").config();
const express = require("express");
const session = require("express-session");
const passport = require("passport");
const { Strategy: SamlStrategy } = require("@node-saml/passport-saml");

const app = express();
app.use(express.urlencoded({ extended: false }));
app.use(express.json());
app.use(session({
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: { secure: false, maxAge: 8 * 60 * 60 * 1000 },
}));
app.use(passport.initialize());
app.use(passport.session());

const samlStrategy = new SamlStrategy(
  {
    entryPoint: `https://login.microsoftonline.com/${process.env.TENANT_ID}/saml2`,
    idpIssuer: `https://sts.windows.net/${process.env.TENANT_ID}/`,
    idpCert: process.env.IDP_CERT,
    issuer: process.env.ENTITY_ID,
    callbackUrl: process.env.ACS_URL,
    wantAuthnResponseSigned: false,
    wantAssertionsSigned: false,
    signatureAlgorithm: "sha256",
    digestAlgorithm: "sha256",
  },
  (profile, done) => done(null, profile),
  (profile, done) => done(null, profile)
);

passport.use(samlStrategy);
passport.serializeUser((user, done) => done(null, user));
passport.deserializeUser((user, done) => done(null, user));

const C = { primary: "#5c35d4", dark: "#3d1fa8", mid: "#7c5ce4", light: "#f0ecff", red: "#c0392b" };

const PROJECTS = [
  { name: "Entra ID Migration", status: "In Progress", due: "2026-06-01", priority: "High",   tasks: 12, done: 7  },
  { name: "Zero Trust Rollout", status: "Planning",     due: "2026-07-15", priority: "High",   tasks: 8,  done: 1  },
  { name: "MFA Enforcement",    status: "In Progress",  due: "2026-05-20", priority: "Medium", tasks: 5,  done: 4  },
  { name: "SSO Demo Environment",status: "Completed",   due: "2026-05-07", priority: "Low",    tasks: 20, done: 20 },
];

const PRIORITY_COLOR = { High: "#c0392b", Medium: "#e67e22", Low: "#0f7938" };
const STATUS_COLOR   = { "In Progress": C.primary, "Planning": "#666", "Completed": "#0f7938" };

app.get("/", (req, res) => {
  if (req.isAuthenticated()) return res.redirect("/dashboard");
  res.send(`<!DOCTYPE html><html><head><title>Gen Five | Project Hub</title></head>
    <body style="font-family:sans-serif;background:linear-gradient(135deg,${C.dark} 0%,${C.primary} 60%,${C.mid} 100%);display:flex;align-items:center;justify-content:center;height:100vh;margin:0">
      <div style="background:white;padding:56px 48px;border-radius:16px;box-shadow:0 8px 40px rgba(0,0,0,0.25);text-align:center;max-width:440px;width:100%">
        <div style="font-size:56px;margin-bottom:8px">📋</div>
        <h1 style="color:${C.primary};margin:12px 0 6px;font-size:28px;font-weight:700">Gen Five</h1>
        <p style="color:#888;font-size:14px;margin:0 0 4px;font-weight:600;text-transform:uppercase;letter-spacing:1px">Project Hub</p>
        <p style="color:#aaa;margin:0 0 36px;font-size:13px">Manage projects · Track tasks · Collaborate</p>
        <a href="/auth/saml" style="display:inline-block;background:${C.primary};color:white;padding:14px 40px;border-radius:8px;text-decoration:none;font-size:16px;font-weight:600;letter-spacing:0.3px;box-shadow:0 4px 12px rgba(92,53,212,0.4)">
          Sign in with Entra ID
        </a>
        <p style="color:#ccc;font-size:12px;margin-top:28px">Cavalry Tenant &nbsp;·&nbsp; Port 3005 &nbsp;·&nbsp; SAML 2.0</p>
      </div>
    </body></html>`);
});

app.get("/auth/saml", passport.authenticate("saml", { failureRedirect: "/login-failed" }));

app.post("/auth/saml/callback",
  passport.authenticate("saml", { failureRedirect: "/login-failed" }),
  (req, res) => {
    req.session.signedInAt = new Date().toISOString();
    res.redirect("/dashboard");
  }
);

app.get("/auth/saml/metadata", (req, res) => {
  res.type("application/xml");
  res.send(samlStrategy.generateServiceProviderMetadata(null, null));
});

app.get("/dashboard", requireAuth, (req, res) => {
  const name  = req.user["http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name"]
    || req.user.nameidentifier || "User";
  const email = req.user["http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress"]
    || req.user.email || "—";

  const signedInAt  = req.session.signedInAt ? new Date(req.session.signedInAt) : new Date();
  const signedInFmt = signedInAt.toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "medium" });
  const expiresAt   = new Date(signedInAt.getTime() + 8 * 60 * 60 * 1000)
    .toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });

  const nameId  = req.user.nameidentifier || "—";
  const issuer  = req.user.issuer || `https://sts.windows.net/${process.env.TENANT_ID}/`;
  const idpName = issuer.includes("windows.net") ? "Microsoft Entra ID" : issuer;

  const projectCards = PROJECTS.map(p => {
    const pct = Math.round((p.done / p.tasks) * 100);
    return `
      <div style="background:white;border-radius:10px;padding:22px;box-shadow:0 2px 8px rgba(0,0,0,0.07);border-top:4px solid ${STATUS_COLOR[p.status]}">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:12px">
          <div style="font-weight:700;color:#222;font-size:15px">${p.name}</div>
          <span style="background:${STATUS_COLOR[p.status]}22;color:${STATUS_COLOR[p.status]};padding:3px 10px;border-radius:20px;font-size:12px;font-weight:600;white-space:nowrap;margin-left:8px">${p.status}</span>
        </div>
        <div style="display:flex;justify-content:space-between;font-size:12px;color:#888;margin-bottom:12px">
          <span>Due: ${p.due}</span>
          <span style="color:${PRIORITY_COLOR[p.priority]};font-weight:600">${p.priority} Priority</span>
        </div>
        <div style="background:#eee;border-radius:4px;height:6px;margin-bottom:6px">
          <div style="background:${STATUS_COLOR[p.status]};width:${pct}%;height:6px;border-radius:4px;transition:width 0.3s"></div>
        </div>
        <div style="font-size:12px;color:#aaa">${p.done}/${p.tasks} tasks complete &nbsp;(${pct}%)</div>
      </div>`;
  }).join("");

  res.send(`<!DOCTYPE html><html><head><title>Gen Five — Dashboard</title></head>
    <body style="font-family:sans-serif;background:#f4f2ff;margin:0;min-height:100vh">

      <!-- Navbar -->
      <nav style="background:${C.primary};color:white;padding:0 32px;display:flex;justify-content:space-between;align-items:center;height:60px;box-shadow:0 2px 12px rgba(92,53,212,0.4)">
        <span style="font-size:20px;font-weight:700">📋 Gen Five &nbsp;<span style="font-weight:300;opacity:0.7;font-size:15px">Project Hub</span></span>
        <div style="display:flex;align-items:center;gap:20px">
          <span style="font-size:14px;opacity:0.9">${email}</span>
          <a href="/logout" style="background:${C.red};color:white;padding:8px 18px;border-radius:6px;text-decoration:none;font-size:14px;font-weight:600">
            Sign Out
          </a>
        </div>
      </nav>

      <!-- Success Banner -->
      <div style="background:${C.dark};color:white;padding:32px 40px;text-align:center">
        <div style="font-size:44px;margin-bottom:8px">✅</div>
        <h2 style="margin:0 0 8px;font-size:24px">Sign In Successful</h2>
        <p style="margin:0;opacity:0.85;font-size:15px">
          Welcome back, <strong>${name}</strong> — authenticated via ${idpName}
        </p>
        <p style="margin:8px 0 0;opacity:0.6;font-size:13px">
          Session started: ${signedInFmt} &nbsp;·&nbsp; Expires at: ${expiresAt}
        </p>
      </div>

      <!-- Content -->
      <div style="padding:36px 40px;max-width:1100px;margin:0 auto">

        <!-- Session info cards -->
        <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:16px;margin-bottom:36px">
          ${[
            ["Signed in as",   name],
            ["Identity Provider", idpName],
            ["Session started",  signedInFmt],
            ["Session expires",  `Today at ${expiresAt}`],
          ].map(([label, val]) => `
            <div style="background:white;padding:18px 20px;border-radius:10px;box-shadow:0 1px 4px rgba(0,0,0,0.07);border-top:3px solid ${C.primary}">
              <div style="color:#aaa;font-size:11px;text-transform:uppercase;letter-spacing:0.8px;margin-bottom:6px">${label}</div>
              <div style="color:#222;font-size:14px;font-weight:700;word-break:break-all">${val}</div>
            </div>`).join("")}
        </div>

        <!-- Projects -->
        <h3 style="color:#333;margin:0 0 14px;font-size:16px">Active Projects</h3>
        <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:16px;margin-bottom:36px">
          ${projectCards}
        </div>

        <!-- SSO session detail -->
        <h3 style="color:#333;margin:0 0 14px;font-size:16px">SSO Session Detail</h3>
        <div style="background:white;border-radius:10px;overflow:hidden;box-shadow:0 1px 4px rgba(0,0,0,0.08);margin-bottom:32px">
          <table style="width:100%;border-collapse:collapse">
            <thead>
              <tr style="background:${C.primary};color:white">
                <th style="padding:12px 16px;text-align:left;font-size:13px;width:35%">Property</th>
                <th style="padding:12px 16px;text-align:left;font-size:13px">Value</th>
              </tr>
            </thead>
            <tbody>
              ${[
                ["User identifier (nameID)", nameId],
                ["Email", email],
                ["Display name", name],
                ["Identity Provider", idpName],
                ["Issuer URI", issuer],
                ["Session started", signedInFmt],
                ["Session duration", "8 hours"],
                ["Session expires", `Today at ${expiresAt}`],
                ["Protocol", "SAML 2.0 (SP-initiated)"],
                ["Entity ID (this app)", process.env.ENTITY_ID || "—"],
              ].map(([k, v], i) => `
                <tr style="background:${i % 2 === 0 ? "white" : "#faf9ff"}">
                  <td style="padding:11px 16px;font-size:13px;color:#666;font-weight:600;border-bottom:1px solid #eee">${k}</td>
                  <td style="padding:11px 16px;font-size:13px;font-family:monospace;border-bottom:1px solid #eee;word-break:break-all">${v}</td>
                </tr>`).join("")}
            </tbody>
          </table>
        </div>

        <!-- Footer -->
        <div style="display:flex;justify-content:space-between;align-items:center">
          <p style="color:#bbb;font-size:12px;margin:0">Gen Five · Port 3005 · Entity ID: ${process.env.ENTITY_ID || "—"}</p>
          <a href="/logout" style="background:${C.red};color:white;padding:10px 24px;border-radius:6px;text-decoration:none;font-size:14px;font-weight:600">
            Sign Out
          </a>
        </div>
      </div>
    </body></html>`);
});

app.get("/logout", (req, res, next) => {
  req.logout((err) => {
    if (err) return next(err);
    req.session.destroy(() => res.redirect("/"));
  });
});

app.get("/login-failed", (req, res) => {
  res.status(401).send(`<!DOCTYPE html><html><head><title>Gen Five — Login Failed</title></head>
    <body style="font-family:sans-serif;background:#f4f2ff;display:flex;align-items:center;justify-content:center;height:100vh;margin:0">
      <div style="background:white;padding:48px;border-radius:16px;box-shadow:0 4px 24px rgba(0,0,0,0.1);text-align:center;max-width:400px">
        <div style="font-size:48px">❌</div>
        <h2 style="color:${C.red};margin:16px 0 8px">Authentication Failed</h2>
        <p style="color:#666;margin-bottom:28px">Entra ID could not verify your identity.</p>
        <a href="/" style="background:${C.primary};color:white;padding:12px 28px;border-radius:8px;text-decoration:none;font-size:15px;font-weight:600">Try Again</a>
      </div>
    </body></html>`);
});

function requireAuth(req, res, next) {
  if (req.isAuthenticated()) return next();
  res.redirect("/auth/saml");
}

const PORT = process.env.PORT || 3005;
app.listen(PORT, () => {
  console.log(`cavalry-sso-saml-operations  →  http://localhost:${PORT}`);
  console.log(`SAML Login:           http://localhost:${PORT}/auth/saml`);
  console.log(`ACS URL:              http://localhost:${PORT}/auth/saml/callback`);
  console.log(`SP Metadata:          http://localhost:${PORT}/auth/saml/metadata`);
});
