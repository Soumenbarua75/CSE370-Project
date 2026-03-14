import React, { createContext, useContext, useReducer, useEffect } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';

// Configure axios defaults
axios.defaults.baseURL = process.env.REACT_APP_API_URL || 'http://localhost:3001/api';

// Auth context
const AuthContext = createContext();

// Auth actions
const AUTH_ACTIONS = {
  LOADING: 'LOADING',
  LOGIN_SUCCESS: 'LOGIN_SUCCESS',
  ADMIN_LOGIN_SUCCESS: 'ADMIN_LOGIN_SUCCESS',
  LOGOUT: 'LOGOUT',
  ERROR: 'ERROR',
};

// Initial state
const initialState = {
  user: null,
  admin: null,
  loading: true,
  error: null,
};

// Auth reducer
function authReducer(state, action) {
  switch (action.type) {
    case AUTH_ACTIONS.LOADING:
      return {
        ...state,
        loading: true,
        error: null,
      };

    case AUTH_ACTIONS.LOGIN_SUCCESS:
      return {
        ...state,
        user: action.payload,
        admin: null,
        loading: false,
        error: null,
      };

    case AUTH_ACTIONS.ADMIN_LOGIN_SUCCESS:
      return {
        ...state,
        admin: action.payload,
        user: null,
        loading: false,
        error: null,
      };

    case AUTH_ACTIONS.LOGOUT:
      return {
        ...state,
        user: null,
        admin: null,
        loading: false,
        error: null,
      };

    case AUTH_ACTIONS.ERROR:
      return {
        ...state,
        loading: false,
        error: action.payload,
      };

    default:
      return state;
  }
}

// Auth provider component
export function AuthProvider({ children }) {
  const [state, dispatch] = useReducer(authReducer, initialState);

  // Check for existing token on mount
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      verifyToken(token);
    } else {
      dispatch({ type: AUTH_ACTIONS.LOGOUT });
    }
  }, []);

  // Set up axios interceptor for token
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    }

    // Response interceptor for handling 401 errors
    const interceptor = axios.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response?.status === 401) {
          logout();
          toast.error('Session expired. Please login again.');
        }
        return Promise.reject(error);
      }
    );

    return () => {
      axios.interceptors.response.eject(interceptor);
    };
  }, [state.user, state.admin]);

  // Verify token with backend
  const verifyToken = async (token) => {
    try {
      dispatch({ type: AUTH_ACTIONS.LOADING });
      
      const response = await axios.get('/auth/verify', {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (response.data.success) {
        const { user, admin, type } = response.data.data;
        
        if (type === 'student' && user) {
          dispatch({ type: AUTH_ACTIONS.LOGIN_SUCCESS, payload: user });
        } else if (type === 'admin' && admin) {
          dispatch({ type: AUTH_ACTIONS.ADMIN_LOGIN_SUCCESS, payload: admin });
        } else {
          throw new Error('Invalid user type');
        }
      } else {
        throw new Error('Token verification failed');
      }
    } catch (error) {
      console.error('Token verification failed:', error);
      localStorage.removeItem('token');
      delete axios.defaults.headers.common['Authorization'];
      dispatch({ type: AUTH_ACTIONS.LOGOUT });
    }
  };

  // Login function
  const login = async (email, password) => {
    try {
      dispatch({ type: AUTH_ACTIONS.LOADING });

      const response = await axios.post('/auth/login', {
        email,
        password,
      });

      if (response.data.success) {
        const { token, user } = response.data.data;
        localStorage.setItem('token', token);
        axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
        dispatch({ type: AUTH_ACTIONS.LOGIN_SUCCESS, payload: user });
        toast.success('Login successful!');
        return { success: true };
      } else {
        throw new Error(response.data.message || 'Login failed');
      }
    } catch (error) {
      const message = error.response?.data?.message || error.message || 'Login failed';
      dispatch({ type: AUTH_ACTIONS.ERROR, payload: message });
      toast.error(message);
      return { success: false, error: message };
    }
  };

  // Admin login function
  const adminLogin = async (email, password) => {
    try {
      dispatch({ type: AUTH_ACTIONS.LOADING });

      const response = await axios.post('/auth/admin/login', {
        email,
        password,
      });

      if (response.data.success) {
        const { token, admin } = response.data.data;
        localStorage.setItem('token', token);
        axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
        dispatch({ type: AUTH_ACTIONS.ADMIN_LOGIN_SUCCESS, payload: admin });
        toast.success('Admin login successful!');
        return { success: true };
      } else {
        throw new Error(response.data.message || 'Admin login failed');
      }
    } catch (error) {
      const message = error.response?.data?.message || error.message || 'Admin login failed';
      dispatch({ type: AUTH_ACTIONS.ERROR, payload: message });
      toast.error(message);
      return { success: false, error: message };
    }
  };

  // Register function
  const register = async (userData) => {
    try {
      dispatch({ type: AUTH_ACTIONS.LOADING });

      const response = await axios.post('/auth/register', userData);

      if (response.data.success) {
        const { token, user } = response.data.data;
        localStorage.setItem('token', token);
        axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
        dispatch({ type: AUTH_ACTIONS.LOGIN_SUCCESS, payload: user });
        toast.success('Registration successful!');
        return { success: true };
      } else {
        throw new Error(response.data.message || 'Registration failed');
      }
    } catch (error) {
      const message = error.response?.data?.message || error.message || 'Registration failed';
      dispatch({ type: AUTH_ACTIONS.ERROR, payload: message });
      toast.error(message);
      return { success: false, error: message };
    }
  };

  // Logout function
  const logout = () => {
    localStorage.removeItem('token');
    delete axios.defaults.headers.common['Authorization'];
    dispatch({ type: AUTH_ACTIONS.LOGOUT });
    toast.success('Logged out successfully');
  };

  const value = {
    user: state.user,
    admin: state.admin,
    loading: state.loading,
    error: state.error,
    login,
    adminLogin,
    register,
    logout,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

// Custom hook to use auth context
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

export default AuthContext;
