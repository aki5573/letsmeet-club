(function () {
  "use strict";
  var API = "https://letsmeet-signup-api.wonderbeam.workers.dev/submit";
  var form = document.getElementById("signup");
  var btn = document.getElementById("submit");
  var msg = document.getElementById("formMsg");
  var loc = document.getElementById("location");
  var locOther = document.getElementById("location_other");
  var lf = document.getElementById("looking_for");
  var dob = document.getElementById("dob");
  var count = document.getElementById("count");

  // DOB picker: latest allowed date is exactly 18 years ago
  function iso(d) { return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
  var now = new Date();
  dob.max = iso(new Date(now.getFullYear() - 18, now.getMonth(), now.getDate()));

  function age(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
    if (!m) return null;
    var y = +m[1], mo = +m[2], d = +m[3];
    var dt = new Date(y, mo - 1, d);
    if (dt.getFullYear() !== y || dt.getMonth() !== mo - 1 || dt.getDate() !== d) return null;
    var a = now.getFullYear() - y;
    if (now.getMonth() + 1 < mo || (now.getMonth() + 1 === mo && now.getDate() < d)) a--;
    return a;
  }

  function setErr(name, text) {
    var p = form.querySelector('.err[data-for="' + name + '"]');
    if (!p) return;
    p.textContent = text || "";
    var f = p.closest(".field");
    if (f) f.classList.toggle("invalid", !!text);
  }

  loc.addEventListener("change", function () {
    var other = loc.value === "__other";
    locOther.hidden = !other;
    if (other) locOther.focus();
    setErr("location", "");
  });

  function updateChips() {
    var parts = lf.value.split(/[,\n]/).map(function (s) { return s.trim().toLowerCase(); });
    document.querySelectorAll(".chip[data-v]").forEach(function (c) {
      c.classList.toggle("on", parts.indexOf(c.dataset.v.toLowerCase()) > -1);
    });
    count.textContent = lf.value.length;
  }
  document.querySelectorAll(".chip[data-v]").forEach(function (c) {
    c.addEventListener("click", function () {
      var v = c.dataset.v;
      var parts = lf.value.split(",").map(function (s) { return s.trim(); }).filter(Boolean);
      var i = parts.map(function (s) { return s.toLowerCase(); }).indexOf(v.toLowerCase());
      if (i > -1) parts.splice(i, 1); else parts.push(v);
      lf.value = parts.join(", ");
      setErr("looking_for", "");
      updateChips();
    });
  });
  lf.addEventListener("input", updateChips);

  var genderRadios = form.querySelectorAll('input[name="gender"]');
  function chosenGender() {
    for (var i = 0; i < genderRadios.length; i++) if (genderRadios[i].checked) return genderRadios[i].value;
    return "";
  }
  genderRadios.forEach(function (r) {
    r.addEventListener("change", function () { setErr("gender", ""); });
  });

  function normInsta(s) {
    s = (s || "").trim();
    s = s.replace(/^(https?:\/\/)?(www\.|m\.)?instagram\.com\//i, "");
    s = s.split(/[\/?#]/)[0];
    s = s.replace(/^@+/, "").trim();
    return s;
  }

  function values() {
    var location = loc.value === "__other" ? locOther.value.trim() : loc.value;
    return {
      name: form.name.value.trim(),
      location: location,
      locality: form.locality.value.trim(),
      gender: chosenGender(),
      email: form.email.value.trim(),
      instagram: normInsta(form.instagram.value),
      occupation: form.occupation.value.trim(),
      dob: dob.value,
      looking_for: lf.value.trim(),
      website: form.website.value
    };
  }

  function validate(v) {
    var bad = null;
    function fail(k, t) { setErr(k, t); if (!bad) bad = k; }
    ["name", "location", "locality", "gender", "email", "instagram", "occupation", "dob", "looking_for"].forEach(function (k) { setErr(k, ""); });
    if (!v.name) fail("name", "Please tell us your name.");
    if (!v.location) fail("location", loc.value === "__other" ? "Please tell us your area or city." : "Please choose your area.");
    if (!v.locality) fail("locality", "Please type your locality, e.g. Rohini or Saket.");
    else if (v.locality.length > 80) fail("locality", "Locality is too long (max 80 characters).");
    if (!v.gender) fail("gender", "Please choose your gender.");
    if (!v.email) fail("email", "Please enter your email.");
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.email)) fail("email", "That email doesn't look right. Please check it.");
    if (!v.instagram) fail("instagram", "Please enter your Instagram handle.");
    else if (!/^[A-Za-z0-9._]{1,30}$/.test(v.instagram)) fail("instagram", "That doesn't look like an Instagram handle. Use only letters, numbers, periods and underscores.");
    if (!v.occupation) fail("occupation", "Please enter your occupation.");
    else if (v.occupation.length > 80) fail("occupation", "Occupation is too long (max 80 characters).");
    if (!v.dob) fail("dob", "Please enter your date of birth.");
    else {
      var a = age(v.dob);
      if (a === null || a < 0 || a > 110) fail("dob", "Please enter a valid date of birth.");
      else if (a < 18) fail("dob", "You must be 18 or older to join Letsmeet Club.");
    }
    if (!v.looking_for) fail("looking_for", "Pick one above or tell us in a few words.");
    return bad;
  }

  function showMsg(t) { msg.textContent = t; msg.hidden = !t; }
  function setLoading(on) {
    btn.disabled = on;
    btn.classList.toggle("loading", on);
    btn.querySelector(".btn-label").textContent = on ? "Sending…" : "Join the list ✨";
  }
  function done(id) {
    form.hidden = true;
    document.getElementById("formHead").hidden = true;
    var el = document.getElementById(id);
    el.hidden = false;
    el.focus();
    el.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    showMsg("");
    var v = values();
    var bad = validate(v);
    if (bad) {
      var el = bad === "location" ? loc : form.elements[bad];
      if (bad === "gender") el = genderRadios[0];
      if (bad === "location" && loc.value === "__other") el = locOther;
      if (el) el.focus();
      return;
    }
    setLoading(true);
    var ctl = ("AbortController" in window) ? new AbortController() : null;
    var timer = ctl ? setTimeout(function () { ctl.abort(); }, 20000) : null;
    fetch(API, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(v),
      signal: ctl ? ctl.signal : undefined
    }).then(function (r) {
      return r.json().catch(function () { return { ok: false, error: "Unexpected response from the server." }; }).then(function (j) { return { r: r, j: j }; });
    }).then(function (res) {
      var r = res.r, j = res.j;
      if (r.ok && j && j.ok === true) { done(j.duplicate === true ? "dupe" : "success"); }
      else { showMsg((j && j.error) || "Something went wrong. Please try again."); }
    }).catch(function () {
      showMsg("We couldn't reach the server. Please check your connection and try again.");
    }).then(function () {
      if (timer) clearTimeout(timer);
      setLoading(false);
    });
  });

  ["name", "locality", "email", "instagram", "occupation", "dob"].forEach(function (k) {
    form.elements[k].addEventListener("input", function () { setErr(k, ""); });
  });
  locOther.addEventListener("input", function () { setErr("location", ""); });
  updateChips();
})();
