import { lazy } from "react";

const Login = lazy(() => import("@/pages/Login"));
const Register = lazy(() => import("@/pages/Register"));
const ForgotPassword = lazy(() => import("@/pages/ForgotPassword"));
const ResetPassword = lazy(() => import("@/pages/ResetPassword"));
const VerifyEmail = lazy(() => import("@/pages/VerifyEmail"));
const Unauthorized = lazy(() => import("@/pages/Unauthorized"));

// Marketing (públicas, sem auth)
const Landing = lazy(() => import("@/pages/marketing/Landing"));
const Pricing = lazy(() => import("@/pages/marketing/Pricing"));
const VsThreeCPlus = lazy(() => import("@/pages/marketing/VsThreeCPlus"));
const Status = lazy(() => import("@/pages/Status"));
const Marketplace = lazy(() => import("@/pages/Marketplace"));
// Conteúdo do widget de chat incorporado no site do cliente (iframe).
const ChatWidget = lazy(() => import("@/pages/ChatWidget"));

export const publicRoutes = [
  { path: "/login", element: Login },
  { path: "/register", element: Register },
  { path: "/forgot-password", element: ForgotPassword },
  { path: "/reset-password", element: ResetPassword },
  { path: "/verify-email", element: VerifyEmail },
  { path: "/unauthorized", element: Unauthorized },
  // Achado 39: a raiz e a URL canonica do site (index.html). Sem esta rota,
  // quem chega pelo Google caia no login em vez da pagina de vendas.
  { path: "/", element: Landing },
  { path: "/landing", element: Landing },
  { path: "/pricing", element: Pricing },
  { path: "/vs/3cplus", element: VsThreeCPlus },
  { path: "/status", element: Status },
  { path: "/marketplace", element: Marketplace },
  { path: "/chat-widget", element: ChatWidget },
];

