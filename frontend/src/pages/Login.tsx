import { useState } from "react";
import GoogleLoginButton from '../components/GoogleLoginButton';
import { API_URL, storeSessionToken } from "../services/api";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import memDeckLogo from "@/assets/images/logos/memdeck-logo-principal.svg";
import { Eye, EyeOff } from "lucide-react";

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();

  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  async function handleLogin(event: React.FormEvent) {
    event.preventDefault();

    setError("");

    try {
      setIsLoading(true);

      const response = await fetch(`${API_URL}/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email,
          password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.message ?? "Não foi possível entrar.");
        return;
      }

      storeSessionToken(data.token);

      navigate("/dashboard");
    } catch {
      setError("Não foi possível conectar ao servidor.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <main className="auth-shell">
      <div className="auth-panel motion-enter">
        <div className="mb-6 flex justify-center">
          <img src={memDeckLogo} alt="MemDeck" className="h-12 w-auto" />
        </div>

        <section className="mb-6">
          <h1 className="text-center text-3xl font-extrabold tracking-tight">
            Entrar na sua conta
          </h1>
        </section>

        <form onSubmit={handleLogin} className="space-y-5">
          <div className="space-y-2">
            <label htmlFor="email" className="text-body font-semibold">
              E-mail
            </label>
            <Input
              id="email"
              type="email"
              autoComplete="username"
              required
              placeholder="seu@email.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="password" className="text-body font-semibold">
              Senha
            </label>

            <div className="relative">
              <Input
                id="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                required
                placeholder="••••••••"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="pr-12"
              />

              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-lg text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring"
                aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
              >
                {showPassword ? (
                  <EyeOff className="h-5 w-5" />
                ) : (
                  <Eye className="h-5 w-5" />
                )}
              </button>
            </div>

          </div>

          {error && <p className="rounded-xl bg-rose-50 p-3 text-sm text-danger" role="alert">{error}</p>}

          <Button
            type="submit"
            className="w-full font-bold"
            disabled={isLoading}
          >
            {isLoading ? "Entrando..." : "Entrar"}
          </Button>
        </form>
        <GoogleLoginButton />

        <p className="mt-6 text-center text-body text-muted-foreground">
          Não tem uma conta?{" "}
          <button
            type="button"
            onClick={() => navigate("/register")}
            className="font-bold text-primary"
          >
            Criar conta
          </button>
        </p>
      </div>
    </main>
  );
}

export default Login;
