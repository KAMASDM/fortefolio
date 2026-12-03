const user = { uid: "test-user", displayName: "Alex Morgan", email: "alex@example.com", photoURL: null, getIdToken: async () => "test-token",
  // Admin claim for browser tests: set localStorage["mock.admin"] = "1".
  getIdTokenResult: async () => ({ claims: { admin: globalThis.localStorage?.getItem("mock.admin") === "1" } }) };
export const useAuth = () => ({ currentUser: user, loading: false, handleGoogleLogin: async () => true, logout: async () => {} });
export const AuthProvider = ({ children }) => children;
export const auth = { currentUser: user };
export const database = {};
