let token: string | null = null;

function setToken(newToken: string) {
  token = newToken;
  localStorage.setItem("accessToken", newToken);
}

function getToken() {
  if (!token) {
    token = localStorage.getItem("accessToken");
  }
  return token;
}

// What is stored now, which another tab may have changed.
function readStored() {
  return localStorage.getItem("accessToken");
}

function clearToken() {
  token = null;
  localStorage.removeItem("accessToken");
}

let logoutcallback: (() => void) | null = null;

function registerLogout(cb: (() => void) | null) {
  logoutcallback = cb;
}

function triggerLogout() {
  if (logoutcallback) logoutcallback();
}

export default {
  setToken,
  getToken,
  readStored,
  clearToken,
  triggerLogout,
  registerLogout
};