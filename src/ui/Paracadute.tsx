import { Component, type ReactNode } from 'react';

/** Se una schermata si rompe, al posto della pagina bianca c'e' come ripartire. */
export class Paracadute extends Component<{ children: ReactNode }, { rotto: boolean }> {
  state = { rotto: false };
  static getDerivedStateFromError() { return { rotto: true }; }
  render() {
    if (!this.state.rotto) return this.props.children;
    return <main className="casa">
      <h1 className="guasto">Qualcosa è andato storto</h1>
      <p>La partita è salvata fino all’ultima mossa.</p>
      <button className="bottone" onClick={() => location.reload()}>Riapri il gioco</button>
    </main>;
  }
}
