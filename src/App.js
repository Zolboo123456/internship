import { BrowserRouter, Routes, Route } from "react-router-dom";
import {
  HomePage,
  NotFound,
  RequestFormPage,
  SignInPage,
  SignUpPage,
} from "./pages";
import { AuthProvider } from "./context";
import { ProtectedRoute } from "./components";

export const App = () => {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <HomePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/request-form"
            element={
              <ProtectedRoute>
                <RequestFormPage />
              </ProtectedRoute>
            }
          />
          <Route path="/sign-in" element={<SignInPage />} />
          <Route path="/sign-up" element={<SignUpPage />} />
          <Route path="/404" element={<NotFound />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
};
