export default function PageHeader({ title, subtitle, action, className = '' }) {
  return (
    <div className={`flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6 ${className}`}>
      <div>
        <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#16302B] tracking-tight">{title}</h1>
        {subtitle && <p className="mt-1.5 text-sm sm:text-base text-[#526B65] max-w-2xl leading-relaxed font-normal">{subtitle}</p>}
      </div>
      {action && <div className="flex-shrink-0">{action}</div>}
    </div>
  );
}
