import { useState } from "react";
import GoogleLoginButton from '../components/GoogleLoginButton';
import { useNavigate } from "react-router-dom";
import { Eye, EyeOff } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import memDeckLogo from "@/assets/images/logos/memdeck-logo-principal.svg";

import { API_URL, storeSessionToken } from "../services/api";

function Register() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const navigate = useNavigate();

  async function handleRegister(event: React.FormEvent) {
    event.preventDefault();

    setError("");

    if (password !== confirmPassword) {
      setError("As senhas não coincidem.");
      return;
    }

    try {
      setIsLoading(true);

      const response = await fetch(`${API_URL}/auth/register`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name,
          email,
          password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.message ?? "Não foi possível criar sua conta.");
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

        <section className="mb-6 text-center">
          <h1 className="text-3xl font-extrabold tracking-tight">Crie sua conta</h1>
        </section>

        <form onSubmit={handleRegister} className="space-y-5">
          <div className="space-y-2">
            <label htmlFor="name" className="text-body font-semibold">
              Nome
            </label>

            <Input
              id="name"
              type="text"
              autoComplete="name"
              required
              placeholder="Seu nome"
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
          </div>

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
                autoComplete="new-password"
                minLength={6}
                required
                aria-describedby="password-hint"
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
            <p id="password-hint" className="text-sm text-muted-foreground">Use pelo menos 6 caracteres.</p>
          </div>

          <div className="space-y-2">
            <label
              htmlFor="confirmPassword"
              className="text-body font-semibold"
            >
              Confirmar senha
            </label>

            <div className="relative">
              <Input
                id="confirmPassword"
                type={showConfirmPassword ? "text" : "password"}
                autoComplete="new-password"
                required
                placeholder="••••••••"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                className="pr-12"
              />

              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-lg text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring"
                aria-label={
                  showConfirmPassword
                    ? "Ocultar confirmação de senha"
                    : "Mostrar confirmação de senha"
                }
              >
                {showConfirmPassword ? (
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
            {isLoading ? "Criando conta..." : "Criar conta"}
          </Button>
        </form>
        <GoogleLoginButton />

        <p className="mt-6 text-center text-body text-muted-foreground">
          Já tem uma conta?{" "}
          <button
            type="button"
            onClick={() => navigate("/login")}
            className="font-bold text-primary"
          >
            Entrar
          </button>
        </p>
      </div>
    </main>
  );
}

export default Register;
