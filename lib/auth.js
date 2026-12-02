'use client';
import { createContext, useContext } from 'react';

export const AuthContext = createContext({ user: null, profile: null, name: '', refresh: () => {}, unread: 0, setUnread: () => {} });
export const useAuth = () => useContext(AuthContext);
