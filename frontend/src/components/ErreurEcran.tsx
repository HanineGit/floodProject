import { Component, type ReactNode } from "react";
import { Erreur } from "./Commun";

/** Une erreur dans un écran affiche l'état d'erreur au lieu d'une page blanche (section 11.2). */
export class ErreurEcran extends Component<{ children: ReactNode; cle: string }, { erreur: boolean }> {
  state = { erreur: false };

  static getDerivedStateFromError() {
    return { erreur: true };
  }

  componentDidUpdate(prev: { cle: string }) {
    if (prev.cle !== this.props.cle && this.state.erreur) this.setState({ erreur: false });
  }

  render() {
    return this.state.erreur ? <Erreur onRetry={() => this.setState({ erreur: false })} /> : this.props.children;
  }
}
