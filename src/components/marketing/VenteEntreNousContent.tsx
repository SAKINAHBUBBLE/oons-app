"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties, TouchEvent as ReactTouchEvent } from "react";
import Link from "next/link";
import { track } from "@vercel/analytics";
import { getStoredUtmParams } from "@/lib/utmTracking";
import { planPriceDisplay } from "@/data/pricing";
import styles from "./VenteEntreNousContent.module.css";

// Reproduction au pixel près de la page de vente de référence validée
// (dossier "Oons-lancement", qui remplace la version précédente). Le HTML,
// les textes, les polices locales, le carrousel de démo et le bandeau
// d'achat sont repris à l'identique ; seules adaptations : les liens oons.fr
// absolus deviennent des routes internes, et les boutons qui mènent à
// l'inscription gardent le suivi analytics déjà existant (CTA + provenance
// UTM), invisible à l'écran — les ancres internes (#essai, #offre) n'en ont
// jamais eu besoin dans la référence et n'en ont pas ici non plus.
function trackCtaClick(location: string) {
  track("cta_click", { location, ...getStoredUtmParams() });
}

function rowAccent(color: string): CSSProperties {
  return { "--c": color } as CSSProperties;
}

const EXAMPLES: Array<{ cat: string; phrase: string }> = [
  { cat: "Douce", phrase: "Quel souvenir de nous deux te fait encore sourire rien que d\u2019y penser ?" },
  {
    cat: "Profond",
    phrase: "Quelle est la chose dont tu as le plus besoin en ce moment et que tu n\u2019oses pas demander ?",
  },
  {
    cat: "Spirituel",
    phrase: "Y a-t-il un verset, une invocation ou un rappel qui t\u2019a portée dans une période difficile ?",
  },
  { cat: "Décalé", phrase: "Quel est le talent le plus inutile mais le plus impressionnant que tu possèdes ?" },
  { cat: "Défi", phrase: "Fais un compliment sincère à la personne à ta droite." },
];

const EXAMPLE_COLORS = ["#ffbad7", "#ed76ae", "#bb96e7", "#d6b7f4", "#ff83bf"];

export function VenteEntreNousContent() {
  const pageRef = useRef<HTMLDivElement>(null);
  const figureRef = useRef<HTMLElement>(null);
  const sceneRef = useRef<HTMLDivElement>(null);
  const asideRef = useRef<HTMLElement>(null);
  const essaiRef = useRef<HTMLElement>(null);
  const offreRef = useRef<HTMLElement>(null);
  const questionSlideRef = useRef<HTMLDivElement>(null);
  const touchStart = useRef<{ x: number; y: number } | null>(null);

  const [index, setIndex] = useState(0);
  const [view, setView] = useState(1);
  const [savedOrder, setSavedOrder] = useState<number[]>([]);

  const current = EXAMPLES[index];
  const currentColor = EXAMPLE_COLORS[index];
  const isSaved = savedOrder.includes(index);

  function show(n: number) {
    setView(((n % 3) + 3) % 3);
  }

  function toggleSave() {
    setSavedOrder((order) => (order.includes(index) ? order.filter((k) => k !== index) : [...order, index]));
  }

  function nextExample() {
    setIndex((i) => (i + 1) % EXAMPLES.length);
    show(1);
  }

  // Remonte le défilement interne de la carte "Question" à chaque nouvel
  // exemple, comme la référence (slides[1].scrollTop = 0 dans draw()).
  useEffect(() => {
    if (questionSlideRef.current) questionSlideRef.current.scrollTop = 0;
  }, [index]);

  function handleTouchStart(e: ReactTouchEvent<HTMLDivElement>) {
    touchStart.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  }

  function handleTouchEnd(e: ReactTouchEvent<HTMLDivElement>) {
    const start = touchStart.current;
    if (!start) return;
    const dx = e.changedTouches[0].clientX - start.x;
    const dy = e.changedTouches[0].clientY - start.y;
    if (Math.abs(dx) > Math.max(45, Math.abs(dy))) {
      show(view - Math.sign(dx));
    }
  }

  // Mise à l'échelle de la roue incrustée dans la photo (scène 800x800).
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

  // Bandeau d'achat sticky : masqué tant que la démo (#essai) n'a pas encore
  // défilé, et à nouveau masqué une fois l'offre (#offre) déjà visible à
  // l'écran (plus besoin du rappel flottant), comme la référence (bar()).
  const [asideHidden, setAsideHidden] = useState(true);
  useEffect(() => {
    function bar() {
      const essai = essaiRef.current;
      const offre = offreRef.current;
      if (!essai || !offre) return;
      setAsideHidden(essai.getBoundingClientRect().bottom > 0 || offre.getBoundingClientRect().top < window.innerHeight);
    }
    bar();
    window.addEventListener("scroll", bar);
    window.addEventListener("resize", bar);
    return () => {
      window.removeEventListener("scroll", bar);
      window.removeEventListener("resize", bar);
    };
  }, []);

  // Bandeau d'achat en position:fixed (voir le CSS module : la référence
  // utilise sticky, cassé ici par le reset global du site sur html/body). On
  // réserve dynamiquement sa hauteur en bas de page pour qu'il ne recouvre
  // jamais la fin du contenu.
  useEffect(() => {
    const page = pageRef.current;
    const aside = asideRef.current;
    if (!page || !aside) return;

    function sync() {
      page!.style.setProperty("--vente-aside-height", asideHidden ? "0px" : `${aside!.offsetHeight}px`);
    }
    sync();
    const observer = new ResizeObserver(sync);
    observer.observe(aside);
    return () => observer.disconnect();
  }, [asideHidden]);

  const trackTransform = useMemo(
    () => `translateX(calc(-${view * 100}% - ${view * 18}px))`,
    [view],
  );

  // Effet "coverflow" demandé par Asma : la carte active vient en avant,
  // les autres reculent et pivotent légèrement, de part et d'autre.
  function slideStyle(i: number): CSSProperties {
    const distance = i - view;
    if (distance === 0) {
      return { transform: "scale(1) rotateY(0deg) translateZ(0)", opacity: 1, zIndex: 2 };
    }
    const angle = distance < 0 ? 26 : -26;
    return {
      transform: `scale(0.82) rotateY(${angle}deg) translateZ(-70px)`,
      opacity: 0.55,
      zIndex: 1,
    };
  }

  const favoris = savedOrder.map((k) => EXAMPLES[k].phrase);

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

      <div className={styles.start}>
        <b>Le jeu de conversation entre amies musulmanes, sur votre téléphone.</b>
        <p>450+ questions et défis · 5 univers</p>
        <a className={styles.btn} href="#essai">
          Essayer une question →
        </a>
        <a href="#offre">
          Découvrir Entre Nous
          <br />
          Essai gratuit puis dès {planPriceDisplay("monthly")}
        </a>
      </div>

      <section className={styles.demo} id="essai" ref={essaiRef}>
        <small>ENTRE NOUS / APERÇU</small>
        <h2>
          À vous de <em>jouer.</em>
        </h2>
        <div
          className={styles.deck}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          <div className={styles.track} style={{ transform: trackTransform }}>
            <div className={styles.slide} style={slideStyle(0)}>
              {/* eslint-disable-next-line @next/next/no-img-element -- reproduction fidèle de la référence */}
              <img className={styles.wheel} src="/vente/accueil-carousel.png" alt="Accueil et roue des cinq univers" />
            </div>
            <div className={styles.slide} style={slideStyle(1)} aria-live="polite" ref={questionSlideRef}>
              {/* eslint-disable-next-line @next/next/no-img-element -- reproduction fidèle de la référence */}
              <img src="/vente/logo.png" alt="Oons" />
              <div className={styles.num} style={{ color: currentColor }}>
                {`0${index + 1}`}
              </div>
              <b className={styles.cat} style={{ background: currentColor }}>
                {current.cat}
              </b>
              <div className={styles.phrase}>{current.phrase}</div>
              <i>à toi !</i>
              <button type="button" className={styles.save} onClick={toggleSave} aria-pressed={isSaved}>
                {isSaved ? "♥ Favori" : "♡ Favori"}
              </button>
            </div>
            <div className={styles.slide} style={slideStyle(2)}>
              {/* eslint-disable-next-line @next/next/no-img-element -- reproduction fidèle de la référence */}
              <img src="/vente/logo.png" alt="Oons" />
              <h3>Mes favoris</h3>
              <div className={styles.list}>
                {favoris.length === 0 ? "Pas encore de favoris" : favoris.map((phrase, i) => <p key={i}>{phrase}</p>)}
              </div>
            </div>
          </div>
        </div>
        <nav aria-label="Aperçu du jeu">
          <button type="button" aria-current={view === 0} onClick={() => show(0)}>
            Roue
          </button>
          <button type="button" aria-current={view === 1} onClick={() => show(1)}>
            Question
          </button>
          <button type="button" aria-current={view === 2} onClick={() => show(2)}>
            Favoris
          </button>
        </nav>
        <div className={styles.actions}>
          <button type="button" className={`${styles.btn} ${styles.next}`} onClick={nextExample}>
            Une autre question ↻
          </button>
          <a className={styles.btn} href="#offre">
            Découvrir le jeu →
          </a>
        </div>
      </section>

      <section className={styles.transition}>
        <p className={styles.intro}>
          Et si une question ouvrait une conversation que vous n&apos;auriez jamais eue ?
        </p>
        <p>Arrêtez-vous un instant, savourez ce moment hors du temps.</p>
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

      <section className={styles.pair}>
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

      <section className={`${styles.pink} ${styles.pair} ${styles.suite}`}>
        <h2>
          Et ce n&#8217;est que
          <br />
          <em>le début.</em>
        </h2>
        <div>
          <p>Oons a été imaginé pour grandir avec vous.</p>
          <p>De nouveaux univers, de nouvelles expériences et de nombreuses surprises sont déjà en préparation.</p>
          <i>L&#8217;aventure ne fait que commencer…</i>
        </div>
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
            <p>
              Tu commences avec 5 tours de roue offerts, sans rien payer. Si tu veux continuer
              ensuite, c&apos;est {planPriceDisplay("monthly")}, ou {planPriceDisplay("annual")} à l&apos;année — résiliable à
              tout moment, directement depuis ton compte.
            </p>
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

      <section className={styles.end} id="offre" ref={offreRef}>
        <small>OONS® / ENTRE NOUS</small>
        <h2>On lance la roue ?</h2>
        <ul>
          <li>5 tours de roue offerts pour découvrir Oons</li>
          <li>Plus de 450 questions et défis</li>
          <li>5 univers de conversation</li>
        </ul>
        <div className={styles.launch}>
          <span>OFFRE DE LANCEMENT</span>
        </div>
        <strong>{planPriceDisplay("monthly")}</strong>
        <p>
          ou {planPriceDisplay("annual")} (offre de lancement) · résiliable à tout moment
        </p>
        <Link className={styles.btn} href="/connexion?mode=inscription" onClick={() => trackCtaClick("offre")}>
          Je commence gratuitement →
        </Link>
      </section>

      <footer>
        {/* eslint-disable-next-line @next/next/no-img-element -- reproduction fidèle de la référence, pas d'optimisation Next nécessaire pour ces images statiques */}
        <img src="/vente/logo.png" alt="Oons" />
        <small>VOUS ÊTES EN NOBLE COMPAGNIE.</small>
        <Link href="/mentions-legales">Mentions légales</Link> · <Link href="/cgv">CGV</Link> ·{" "}
        <Link href="/confidentialite">Confidentialité</Link>
      </footer>

      <aside ref={asideRef} hidden={asideHidden}>
        <div>
          Essai gratuit · 5 tours offerts
          <br />
          Puis dès {planPriceDisplay("monthly")}
        </div>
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
