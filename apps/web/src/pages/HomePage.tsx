import { Link } from 'react-router';
import { useCategories, useKits, useProducts } from '@ktr/app-core';
import { formatXof } from '@ktr/shared';
import { ButtonLink, CATEGORY_ICONS, ErrorState, ProductCard, Spinner } from '@/components/ui';
import { useDocumentTitle } from '@/lib/useDocumentTitle';

export default function HomePage() {
  useDocumentTitle();
  const categories = useCategories();
  const featured = useProducts({ featured: true, pageSize: 8 });
  const kits = useKits();

  return (
    <div className="space-y-12">
      <section className="rounded-2xl bg-gradient-to-br from-brand-700 to-brand-900 p-8 text-white sm:p-12">
        <p className="text-sm uppercase tracking-widest text-brand-200">Livraison à Abidjan</p>
        <h1 className="mt-2 max-w-2xl text-3xl font-extrabold sm:text-5xl">
          Vos courses du mois, en un kit.
        </h1>
        <p className="mt-4 max-w-xl text-brand-100">
          Riz, huile, sucre, pâtes… Choisissez un kit tout prêt ou composez le vôtre, et payez en une fois ou
          en plusieurs fois par Mobile Money.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <ButtonLink href="/constructeur-de-kit" variant="secondary">
            Composer mon kit
          </ButtonLink>
          <ButtonLink href="/catalogue" variant="ghost">
            <span className="text-white">Voir le catalogue →</span>
          </ButtonLink>
        </div>
      </section>

      <section aria-labelledby="cats">
        <h2 id="cats" className="mb-4 text-xl font-bold">
          Catégories
        </h2>
        {categories.isLoading ? (
          <Spinner />
        ) : categories.error ? (
          <ErrorState error={categories.error} />
        ) : (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
            {categories.data?.items.map((c) => (
              <li key={c.id}>
                <Link
                  to={`/catalogue?categorie=${c.slug}`}
                  className="flex h-full flex-col items-center gap-2 rounded-xl bg-white p-4 text-center text-sm font-medium shadow-sm ring-1 ring-black/5 hover:ring-brand-500"
                >
                  <span className="text-3xl" aria-hidden>
                    {CATEGORY_ICONS[c.slug] ?? '🛒'}
                  </span>
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="kits">
        <div className="mb-4 flex items-end justify-between">
          <h2 id="kits" className="text-xl font-bold">
            Nos kits
          </h2>
          <Link to="/catalogue?type=kits" className="text-sm font-medium text-brand-700 hover:underline">
            Tous les kits →
          </Link>
        </div>
        {kits.isLoading ? (
          <Spinner />
        ) : kits.error ? (
          <ErrorState error={kits.error} />
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {kits.data?.items.map((k) => (
              <li key={k.id} className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-black/5">
                <p className="text-3xl" aria-hidden>
                  {CATEGORY_ICONS['kit']}
                </p>
                <h3 className="mt-2 font-semibold">{k.name}</h3>
                <p className="mt-1 line-clamp-2 text-sm text-neutral-600">{k.description}</p>
                <p className="mt-3 text-sm">
                  {k.type === 'CUSTOM' ? 'dès ' : ''}
                  <b>{formatXof(k.price)}</b>
                </p>
                <Link
                  to={k.type === 'CUSTOM' ? '/constructeur-de-kit' : `/kits/${k.id}`}
                  className="mt-3 inline-block text-sm font-semibold text-brand-700 hover:underline"
                >
                  {k.type === 'CUSTOM' ? 'Composer' : 'Voir le kit'} →
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="feat">
        <h2 id="feat" className="mb-4 text-xl font-bold">
          Produits mis en avant
        </h2>
        {featured.isLoading ? (
          <Spinner />
        ) : featured.error ? (
          <ErrorState error={featured.error} />
        ) : (
          <ul className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {featured.data?.items.map((p) => (
              <li key={p.id}>
                <ProductCard product={p} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="grid gap-4 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-black/5 sm:grid-cols-3">
        {[
          ['📦', 'Livraison à Abidjan', 'Choisissez votre adresse, nous livrons à domicile.'],
          ['📱', 'Mobile Money', 'Orange Money et Wave, comptant ou en plusieurs fois.'],
          ['✅', 'Prix et stock fiables', 'Les prix et la disponibilité sont vérifiés à chaque étape.'],
        ].map(([icon, title, text]) => (
          <div key={title}>
            <p className="text-2xl" aria-hidden>
              {icon}
            </p>
            <p className="mt-1 font-semibold">{title}</p>
            <p className="text-sm text-neutral-600">{text}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
