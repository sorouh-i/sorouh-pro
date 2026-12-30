export function PageHeader({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <section className="bg-gradient-to-b from-slate-50 to-blue-50 px-6 py-16">
      <div className="mx-auto max-w-3xl text-center">
        <h1 className="text-3xl font-extrabold leading-tight text-slate-900 md:text-5xl">
          {title}
        </h1>
        <p className="mt-4 text-base text-slate-600 md:text-lg">{description}</p>
      </div>
    </section>
  );
}