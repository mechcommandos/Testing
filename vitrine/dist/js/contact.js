// Formulaire de contact : envoie le message à api/contact (JSON) et affiche le résultat.
(function () {
  'use strict';
  var form = document.getElementById('contact-form');
  if (!form) return;
  var status = form.querySelector('.s-form-status');
  var button = form.querySelector('button[type="submit"]');
  var mail = form.getAttribute('data-mail') || 'contact@layjou.com';
  var fields = ['name', 'email', 'message'];
  var L = (document.documentElement.lang || 'fr').slice(0, 2);
  var S = {
    fr: { check: 'Vérifiez les champs signalés.', sending: 'Envoi en cours…', sent: 'Merci, votre message est bien parti. Nous vous répondrons par e-mail.', tooMany: 'Trop de messages envoyés depuis votre connexion. Réessayez dans une heure, ou écrivez à ', down: 'Le formulaire est indisponible pour le moment. Écrivez-nous directement à ', net: 'Envoi impossible (connexion ?). Réessayez, ou écrivez à ' },
    en: { check: 'Please check the highlighted fields.', sending: 'Sending…', sent: 'Thank you, your message has been sent. We will reply by email.', tooMany: 'Too many messages sent from your connection. Try again in an hour, or write to ', down: 'The form is unavailable right now. Write to us directly at ', net: 'Could not send (connection?). Try again, or write to ' },
    es: { check: 'Revise los campos señalados.', sending: 'Enviando…', sent: 'Gracias, su mensaje se ha enviado. Le responderemos por correo electrónico.', tooMany: 'Demasiados mensajes enviados desde su conexión. Inténtelo de nuevo dentro de una hora o escriba a ', down: 'El formulario no está disponible por el momento. Escríbanos directamente a ', net: 'No se pudo enviar (¿conexión?). Inténtelo de nuevo o escriba a ' }
  };
  var T = S[L] || S.fr;

  function say(text, ok) {
    status.textContent = text;
    status.className = 's-form-status ' + (ok ? 'ok' : 'ko');
  }
  function mark(name, bad) {
    var input = form.elements[name];
    var err = document.getElementById('c-' + name + '-err');
    if (input) input.setAttribute('aria-invalid', bad ? 'true' : 'false');
    if (err) err.hidden = !bad;
  }
  function check() {
    var bad = [];
    var name = form.elements.name.value.trim();
    var email = form.elements.email.value.trim();
    var message = form.elements.message.value.trim();
    if (!name || name.length > 120) bad.push('name');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 255) bad.push('email');
    if (message.length < 10 || message.length > 5000) bad.push('message');
    return bad;
  }
  function show(bad) {
    fields.forEach(function (f) { mark(f, bad.indexOf(f) !== -1); });
    if (bad.length) {
      var first = form.elements[bad[0]];
      if (first) first.focus();
    }
  }

  fields.forEach(function (f) {
    form.elements[f].addEventListener('input', function () {
      if (this.getAttribute('aria-invalid') === 'true') mark(f, check().indexOf(f) !== -1);
    });
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var bad = check();
    show(bad);
    if (bad.length) { say(T.check, false); return; }
    button.disabled = true;
    say(T.sending, true);
    var body = {
      name: form.elements.name.value.trim(),
      email: form.elements.email.value.trim(),
      subject: form.elements.subject.value,
      message: form.elements.message.value.trim(),
      website: form.elements.website.value
    };
    fetch(form.getAttribute('data-api'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-layjou': '1' },
      body: JSON.stringify(body),
      credentials: 'same-origin'
    }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (data) { return { status: res.status, data: data }; });
    }).then(function (r) {
      if (r.status >= 200 && r.status < 300 && r.data && r.data.ok) {
        form.reset();
        show([]);
        say(T.sent, true);
      } else if (r.status === 400 && r.data && Array.isArray(r.data.fields)) {
        show(r.data.fields);
        say(T.check, false);
      } else if (r.status === 429) {
        say(T.tooMany + mail + '.', false);
      } else {
        say(T.down + mail + '.', false);
      }
    }).catch(function () {
      say(T.net + mail + '.', false);
    }).then(function () {
      button.disabled = false;
    });
  });
})();
