import { Component, useEffect, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "./config/firebase.js";
import Login from "./pages/Login.jsx";
import Dashboard from "./pages/Dashboard.jsx";

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  render() {
    if (this.state.error) {
      return (
        <div style={{ padding: 24, fontFamily: "sans-serif", color: "#991b1b" }}>
          <h3>Erro ao renderizar a aplicação</h3>
          <pre style={{ whiteSpace: "pre-wrap" }}>
            {String(this.state.error?.message || this.state.error)}
          </pre>
        </div>
      );
    }
    return this.props.children;
  }
}

function ConteudoApp() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState("");

  useEffect(() => {
    try {
      const unsubscribe = onAuthStateChanged(
        auth,
        (currentUser) => {
          setUser(currentUser);
          setLoading(false);
        },
        (err) => {
          setAuthError(String(err?.message || err));
          setLoading(false);
        }
      );
      return () => unsubscribe();
    } catch (err) {
      setAuthError(String(err?.message || err));
      setLoading(false);
    }
  }, []);

  if (authError) {
    return (
      <div style={{ padding: 24, fontFamily: "sans-serif", color: "#991b1b" }}>
        <h3>Erro na autenticação / Firebase</h3>
        <pre style={{ whiteSpace: "pre-wrap" }}>{authError}</pre>
      </div>
    );
  }

  if (loading) {
    return <div style={{ padding: 24, fontFamily: "sans-serif" }}>Carregando...</div>;
  }

  if (!user) {
    return <Login />;
  }

  return <Dashboard user={user} />;
}

export default function App() {
  return (
    <ErrorBoundary>
      <ConteudoApp />
    </ErrorBoundary>
  );
}
