const form = document.getElementById('accountForm');
const message = document.getElementById('formMessage');
const button = document.getElementById('submitBtn');
document.getElementById('year').textContent = new Date().getFullYear();

form.addEventListener('submit', (event) => {
  event.preventDefault();
  message.textContent = 'Customer sign-in is not configured yet. Please contact DragonHost support.';
  message.setAttribute('role', 'status');
});
