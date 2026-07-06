// ===== MOKAP Temizlik — Admin auth guard (tüm admin sayfalarında ortak) =====
import { auth } from './firebase-init.js';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
} from 'https://www.gstatic.com/firebasejs/10.13.0/firebase-auth.js';

// Korumalı sayfalarda çağrılır: giriş yoksa login.html'e yönlendirir.
// Giriş varsa callback(user) çalışır.
export function requireAuth(callback) {
  onAuthStateChanged(auth, (user) => {
    if (!user) {
      window.location.href = 'login.html';
      return;
    }
    callback(user);
  });
}

export async function login(email, password) {
  return signInWithEmailAndPassword(auth, email, password);
}

export async function logout() {
  await signOut(auth);
  window.location.href = 'login.html';
}

// Ortak sidebar davranışı: kullanıcı e-postasını göster + çıkış butonu + mobil menü
export function initAdminShell(user) {
  const emailEl = document.getElementById('adminUserEmail');
  if (emailEl) emailEl.textContent = user.email;

  const logoutBtn = document.getElementById('adminLogoutBtn');
  if (logoutBtn) logoutBtn.addEventListener('click', logout);

  const navToggle = document.getElementById('adminNavToggle');
  const sidebar = document.getElementById('adminSidebar');
  const closeBtn = document.getElementById('adminSidebarClose');

  if (navToggle && sidebar) {
    // Sidebar açıkken arkayı karartan ve tıklanınca kapatan overlay
    let overlay = document.getElementById('adminOverlay');
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.id = 'adminOverlay';
      overlay.className = 'admin-overlay';
      document.body.appendChild(overlay);
    }

    let scrollY = 0;

    function openSidebar() {
      scrollY = window.scrollY;
      sidebar.classList.add('is-open');
      overlay.classList.add('is-visible');
      document.body.classList.add('admin-no-scroll');
      document.body.style.top = `-${scrollY}px`;
    }
    function closeSidebar() {
      sidebar.classList.remove('is-open');
      overlay.classList.remove('is-visible');
      document.body.classList.remove('admin-no-scroll');
      document.body.style.top = '';
      window.scrollTo(0, scrollY);
    }

    navToggle.addEventListener('click', () => {
      sidebar.classList.contains('is-open') ? closeSidebar() : openSidebar();
    });
    overlay.addEventListener('click', closeSidebar);
    if (closeBtn) closeBtn.addEventListener('click', closeSidebar);
    sidebar.querySelectorAll('.admin-nav-link').forEach((link) => {
      link.addEventListener('click', closeSidebar);
    });
  }
}

export function showToast(message, type = 'success') {
  let toast = document.getElementById('adminToast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'adminToast';
    toast.className = 'admin-toast';
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.className = `admin-toast admin-toast--${type} is-visible`;
  clearTimeout(toast._hideTimer);
  toast._hideTimer = setTimeout(() => toast.classList.remove('is-visible'), 3000);
}
