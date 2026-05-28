import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import type { RootState } from '../store';

const API_BASE = import.meta.env.VITE_API_URL || '';

const baseQuery = fetchBaseQuery({
  baseUrl: `${API_BASE}/api/v1`,
  prepareHeaders: (headers, { getState }) => {
    const token = (getState() as RootState).auth.token;
    if (token) headers.set('authorization', `Bearer ${token}`);
    return headers;
  },
});

export const api = createApi({
  baseQuery,
  tagTypes: ['Dashboard', 'Transactions', 'Accounts', 'Categories', 'Uploads', 'Budgets'],
  endpoints: (builder) => ({
    // Auth
    login: builder.mutation({ query: (body) => ({ url: '/auth/login', method: 'POST', body }) }),
    register: builder.mutation({ query: (body) => ({ url: '/auth/register', method: 'POST', body }) }),
    getProfile: builder.query({ query: () => '/auth/profile' }),

    // Dashboard
    getDashboard: builder.query({ query: () => '/dashboard/stats', providesTags: ['Dashboard'] }),
    getInsights: builder.query({ query: () => '/dashboard/insights', providesTags: ['Dashboard'] }),
    getAnalytics: builder.query({ query: (params) => ({ url: '/analytics', params }), providesTags: ['Dashboard'] }),

    // Transactions
    getTransactions: builder.query({
      query: (params) => ({ url: '/transactions', params }),
      providesTags: ['Transactions'],
    }),
    updateCategory: builder.mutation({
      query: ({ id, category }) => ({ url: `/transactions/${id}/category`, method: 'PATCH', body: { category } }),
      invalidatesTags: ['Transactions', 'Dashboard'],
    }),

    // Uploads
    parseStatement: builder.mutation({
      query: (formData) => ({ url: '/uploads/parse', method: 'POST', body: formData }),
    }),
    confirmUpload: builder.mutation({
      query: (body) => ({ url: '/uploads/confirm', method: 'POST', body }),
      invalidatesTags: ['Transactions', 'Dashboard', 'Uploads'],
    }),
    getUploads: builder.query({ query: () => '/uploads', providesTags: ['Uploads'] }),

    // Accounts
    getAccounts: builder.query({ query: () => '/accounts', providesTags: ['Accounts'] }),
    createAccount: builder.mutation({
      query: (body) => ({ url: '/accounts', method: 'POST', body }),
      invalidatesTags: ['Accounts'],
    }),

    // Categories
    getCategories: builder.query({ query: () => '/categories', providesTags: ['Categories'] }),
    createCategory: builder.mutation({
      query: (body) => ({ url: '/categories', method: 'POST', body }),
      invalidatesTags: ['Categories'],
    }),
    deleteCategory: builder.mutation({
      query: (id) => ({ url: `/categories/${id}`, method: 'DELETE' }),
      invalidatesTags: ['Categories'],
    }),

    // Budgets
    getBudgets: builder.query({ query: (month) => ({ url: '/budgets', params: { month } }), providesTags: ['Budgets'] }),
    upsertBudget: builder.mutation({
      query: (body) => ({ url: '/budgets', method: 'POST', body }),
      invalidatesTags: ['Budgets', 'Dashboard'],
    }),

    // Password Vault
    getVault: builder.query({ query: () => '/vault', providesTags: ['Vault' as any] }),
    saveVaultPassword: builder.mutation({
      query: (body) => ({ url: '/vault', method: 'POST', body }),
      invalidatesTags: ['Vault' as any],
    }),
    deleteVaultPassword: builder.mutation({
      query: (accountId) => ({ url: `/vault/${accountId}`, method: 'DELETE' }),
      invalidatesTags: ['Vault' as any],
    }),
  }),
});

export const {
  useLoginMutation,
  useRegisterMutation,
  useGetProfileQuery,
  useGetDashboardQuery,
  useGetInsightsQuery,
  useGetAnalyticsQuery,
  useGetTransactionsQuery,
  useUpdateCategoryMutation,
  useParseStatementMutation,
  useConfirmUploadMutation,
  useGetUploadsQuery,
  useGetAccountsQuery,
  useCreateAccountMutation,
  useGetCategoriesQuery,
  useCreateCategoryMutation,
  useDeleteCategoryMutation,
  useGetBudgetsQuery,
  useUpsertBudgetMutation,
  useGetVaultQuery,
  useSaveVaultPasswordMutation,
  useDeleteVaultPasswordMutation,
} = api;
