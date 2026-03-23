import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import api from '../utils/api'

export const useAuthStore = create(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      isLoading: false,

      login: async (email, password) => {
        set({ isLoading: true })
        const res = await api.post('/auth/login', { email, password })
        set({ user: res.data.user, token: res.data.access_token, isLoading: false })
        return res.data
      },

      register: async (name, email, password) => {
        set({ isLoading: true })
        const res = await api.post('/auth/register', { name, email, password })
        set({ user: res.data.user, token: res.data.access_token, isLoading: false })
        return res.data
      },

      logout: () => set({ user: null, token: null }),

      isAuthenticated: () => !!get().token,
    }),
    { name: 'circuitmind-auth', partialize: (s) => ({ token: s.token, user: s.user }) }
  )
)
