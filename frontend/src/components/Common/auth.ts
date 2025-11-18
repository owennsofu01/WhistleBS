// Utility functions to manage auth state

export const setUserSession = (user: { username: string; role: string }) => {
  localStorage.setItem("loggedInUser", JSON.stringify(user));
};

export const getUserSession = () => {
  const user = localStorage.getItem("loggedInUser");
  return user ? JSON.parse(user) : null;
};

export const clearUserSession = () => {
  localStorage.removeItem("loggedInUser");
};

export const isAuthenticated = () => !!getUserSession();
