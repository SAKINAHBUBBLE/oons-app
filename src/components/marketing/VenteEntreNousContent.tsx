"use client";

import { useEffect, useRef } from "react";
import type { CSSProperties } from "react";
import Link from "next/link";
import { track } from "@vercel/analytics";
import { getStoredUtmParams } from "@/lib/utmTracking";
import styles from "./VenteEntreNousContent.module.css";

// Reproduction au pixel près de la page de vente de référence validée
// (Oons-final/reference/index.html, cf. design-reference/). Le HTML, les
// textes, les polices locales et le script de superposition de la roue sont
// repris à l'identique ; seule adaptation : les liens oons.fr absolus
// deviennent des routes internes, et les boutons gardent leur suivi
// analytics déjà existant (CTA + provenance UTM), invisible à l'écran.
function trackCtaClick(location: string) {
  track("cta_click", { location, ...getStoredUtmParams() });
}

// --c est une variable CSS par ligne d'univers (reference : style="--c:...").
function rowAccent(color: string): CSSProperties {
  return { "--c": color } as CSSProperties;
}

export function VenteEntreNousContent() {
  const pageRef = useRef<HTMLDivElement>(null);
  const figureRef = useRef<HTMLElement>(null);
  const sceneRef = useRef<HTMLDivElement>(null);
  const asideRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const box = figureRef.current;
    const scene = sceneRef.current;
    if (!box || !scene) return;

    function fit() {
      scene!.style.transform = `scale(${box!.clientWidth / 800})`;
    }
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(box);
    return () => observer.disconnect();
  }, []);

  // Le bandeau d'achat est en position:fixed (voir le CSS module : la
  // référence utilise sticky, cassé ici par le reset global du site sur
  // html/body). On réserve dynamiquement sa hauteur en bas de page pour
  // qu'il ne recouvre jamais la fin du contenu.
  useEffect(() => {
    const page = pageRef.current;
    const aside = asideRef.current;
    if (!page || !aside) return;

    function sync() {
      page!.style.setProperty("--vente-aside-height", `${aside!.offsetHeight}px`);
    }
    sync();
    const observer = new ResizeObserver(sync);
    observer.observe(aside);
    return () => observer.disconnect();
  }, []);

  return (
    <div className={styles.page} ref={pageRef}>
      <header>
        {/* eslint-disable-next-line @next/next/no-img-element -- reproduction fidèle de la référence, pas d'optimisation Next nécessaire pour ces images statiques */}
        <img src="/vente/logo.png" alt="Oons" />
        <Link href="/connexion">Déjà client ? Se connecter →</Link>
      </header>

      <section className={styles.cover}>
        <div>
          <small>PENSÉ POUR LES FEMMES MUSULMANES ET LA BEAUTÉ D&apos;UN MOMENT PARTAGÉ.</small>
          <h1>
            On devait juste
            <br />
            <em>prendre un thé.</em>
          </h1>
          <i className={styles.minuit}>Il est déjà minuit.</i>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element -- reproduction fidèle de la référence, pas d'optimisation Next nécessaire pour ces images statiques */}
        <img src="/vente/amies.png" alt="Quatre amies autour d’un thé" />
      </section>

      <section className={styles.lead}>
        <main>
          <p className={styles.intro}>
            Et si une question ouvrait une conversation que vous n&apos;auriez jamais eue ?
          </p>
          <p>Arrêtez-vous un instant, savourez ce moment hors du temps.</p>
          <blockquote>
            <b>Douceur</b>
            Quel souvenir de nous deux te fait encore sourire rien que d&apos;y penser ?
          </blockquote>
          <Link
            className={styles.btn}
            href="/connexion?mode=inscription"
            onClick={() => trackCtaClick("hero")}
          >
            Découvrir Oons →
          </Link>
          <small>+ de 450 questions &amp; défis · 5 univers · Achat unique · Sans abonnement</small>
        </main>
      </section>

      <section>
        <small>PARFOIS, IL SUFFIT D&apos;UNE QUESTION</small>
        <h2>
          Les belles conversations ne se prévoient <em>pas toujours.</em>
        </h2>
        <p>
          Un café qui se prolonge. Un trajet partagé. Une soirée tranquille entre proches. Puis une
          question que personne n&apos;aurait pensé à poser.
        </p>
        <p>
          Oons crée simplement l&apos;occasion. <i>La conversation vous appartient.</i>
        </p>
        <div className={styles.grid}>
          <article>
            <strong>1</strong>
            <h3>Lancez la roue</h3>
            Laissez-la vous guider vers l&apos;un des cinq univers.
          </article>
          <article>
            <strong>2</strong>
            <h3>Découvrez la question</h3>
            Une question douce, profonde, spirituelle, un défi… ou parfois quelque chose de plus
            inattendu.
          </article>
          <article>
            <strong>3</strong>
            <h3>Prenez le temps d&apos;échanger</h3>
            Chacune répond à son tour, écoute, partage ce qu&apos;elle souhaite… et laisse la
            conversation suivre son chemin.
          </article>
        </div>
        <Link
          className={styles.btn}
          href="/connexion?mode=inscription"
          onClick={() => trackCtaClick("apres-etapes")}
        >
          Commencer maintenant →
        </Link>
      </section>

      <section className={`${styles.pair} ${styles.pink}`}>
        <div>
          <small>5 UNIVERS · UNE MÊME ROUE</small>
          <h2>
            Des conversations qui prennent le temps <em>d&apos;aller quelque part.</em>
          </h2>
          <p>
            Parfois douces. Parfois profondes. Parfois spirituelles. Certaines invitent à réfléchir
            ou à agir. D&apos;autres apportent cette touche de légèreté qui fait aussi la beauté
            d&apos;un moment partagé.
          </p>
        </div>
        <div>
          <div className={styles.row} style={rowAccent("#ffbad7")}>
            <b>Douceur</b>
            Pour accueillir les souvenirs, les émotions et les choses simples qui comptent.
          </div>
          <div className={styles.row} style={rowAccent("#ec70a6")}>
            <b>Profond</b>
            Pour aller au-delà des conversations habituelles et mettre des mots sur ce qui nous
            habite.
          </div>
          <div className={styles.row} style={rowAccent("#b48ae4")}>
            <b>Spirituel</b>
            Pour parler de foi, de gratitude, de notre lien à Allah et de ce que l&apos;on souhaite
            cultiver intérieurement.
          </div>
          <div className={styles.row} style={rowAccent("#ff539e")}>
            <b>Défi</b>
            Pour transformer certaines réflexions en petits pas concrets.
          </div>
          <div className={styles.row} style={rowAccent("#d4bdf7")}>
            <b>Décalé</b>
            Pour respirer, sourire et laisser aussi une place à la spontanéité.
          </div>
        </div>
      </section>

      <section>
        <h2>Un aperçu des questions</h2>
        <div className={`${styles.grid} ${styles.q}`}>
          <article>
            <b>Profond</b>
            Quelle est la chose dont tu as le plus besoin en ce moment et que tu n&apos;oses pas
            demander ?
          </article>
          <article>
            <b>Spirituel</b>
            Y a-t-il un verset, une invocation ou un rappel qui t&apos;a portée dans une période
            difficile ?
          </article>
          <article>
            <b>Décalé</b>
            Quel est le talent le plus inutile mais le plus impressionnant que tu possèdes ?
          </article>
        </div>
        <Link
          className={styles.btn}
          href="/connexion?mode=inscription"
          onClick={() => trackCtaClick("apercu-questions")}
        >
          Rejoins-nous →
        </Link>
      </section>

      <section className={styles.story} id="framboise">
        <figure
          ref={figureRef}
          role="img"
          aria-label="La roue Oons entre deux matchas glacés et une tartelette aux framboises"
        >
          <div className={styles.scene} ref={sceneRef}>
            {/* eslint-disable-next-line @next/next/no-img-element -- reproduction fidèle de la référence, pas d'optimisation Next nécessaire pour ces images statiques */}
            <img src="/vente/accueil.png" alt="" />
          </div>
        </figure>
        <div className={styles.storyCopy}>
          <h2>
            Plus qu&apos;occuper un moment, <em>lui donner de la valeur.</em>
          </h2>
          <p>
            Oons est né d&apos;une envie simple : créer un espace où les femmes musulmanes peuvent
            prendre le temps d&apos;échanger autrement.
          </p>
          <p>
            Parce que nos conversations peuvent parler de nos relations, de nos rêves, de nos
            difficultés et de nos souvenirs, mais aussi de nos liens à Allah et de ce qui nourrit
            notre cœur.
          </p>
          <p>
            Oons laisse naturellement sa place à la profondeur, à la douceur et à la légèreté, dans
            un univers pensé pour être en accord avec vos valeurs.
          </p>
          <i>Des conversations qui rapprochent. Des instants que l&apos;on garde.</i>
        </div>
      </section>

      <section className={`${styles.pink} ${styles.pair}`}>
        <div>
          <small>LA BIENVEILLANCE AVANT TOUT</small>
          <h2>
            Oons invite. <em>Il n&apos;impose jamais.</em>
          </h2>
          <p>Vous choisissez ce que vous partagez. Vous choisissez jusqu&apos;où vous allez.</p>
        </div>
        <ul>
          <li>Il n&apos;y a pas de bonne ou de mauvaise réponse.</li>
          <li>Pas de niveau d&apos;intimité à atteindre.</li>
          <li>Une question ne vous inspire pas ? Passez-la.</li>
          <li>Vous préférez garder quelque chose pour vous ? Gardez-le.</li>
          <li>Chacune choisit ce qu&apos;elle souhaite partager et avance à son rythme.</li>
        </ul>
      </section>

      <section className={styles.pair}>
        <h2>
          Quelques questions <em>avant de commencer ?</em>
        </h2>
        <div>
          <details open>
            <summary>Oons est-il une application ou un jeu physique ?</summary>
            <p>
              Oons est une application web mobile. Aucun jeu physique à recevoir et rien à
              télécharger depuis un store : vous y accédez directement en ligne.
            </p>
          </details>
          <details>
            <summary>Faut-il payer un abonnement ?</summary>
            <p>Non. Oons s&apos;achète une seule fois. Il n&apos;y a aucun abonnement mensuel.</p>
          </details>
          <details>
            <summary>À combien peut-on jouer ?</summary>
            <p>Oons est fait pour être partagé. Vous pouvez jouer à deux comme à plusieurs.</p>
          </details>
          <details>
            <summary>Peut-on passer une question ?</summary>
            <p>
              Toujours. Si une question ou un défi ne vous inspire pas ou vous met mal à
              l&apos;aise, passez simplement à la suivante. Sans justification.
            </p>
          </details>
        </div>
      </section>

      <section className={styles.end}>
        <small>OONS®</small>
        <h2>Plus de 450 occasions d&apos;avoir une conversation différente.</h2>
        <strong>19,90 €</strong>
        <Link
          className={styles.btn}
          href="/connexion?mode=inscription"
          onClick={() => trackCtaClick("prix-final")}
        >
          Commencer avec Oons →
        </Link>
        <small>Achat unique · Sans abonnement · Accès immédiat</small>
      </section>

      <footer>
        {/* eslint-disable-next-line @next/next/no-img-element -- reproduction fidèle de la référence, pas d'optimisation Next nécessaire pour ces images statiques */}
        <img src="/vente/logo.png" alt="Oons" />
        <small>VOUS ÊTES EN NOBLE COMPAGNIE.</small>
        <Link href="/mentions-legales">Mentions légales</Link> · <Link href="/cgv">CGV</Link> ·{" "}
        <Link href="/confidentialite">Confidentialité</Link>
      </footer>

      <aside ref={asideRef}>
        Oons · 19,90 € · achat unique{" "}
        <Link
          className={styles.btn}
          href="/connexion?mode=inscription"
          onClick={() => trackCtaClick("sticky-bar")}
        >
          Commencer →
        </Link>
      </aside>
    </div>
  );
}
