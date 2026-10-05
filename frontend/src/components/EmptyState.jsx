export default function EmptyState({ icon: Icon, title, description, action, className = '' }) {
  return (
    <div className={`bg-white rounded-3xl border border-[#D8E8E2] shadow-sm p-10 sm:p-12 text-center max-w-lg mx-auto ${className}`}>
      {Icon && (
        <div className="w-16 h-16 bg-[#E8F6EF] rounded-2xl flex items-center justify-center mx-auto mb-4 text-[#0F8A5F]">
          <Icon size={32} />
        </div>
      )}
      <h3 className="text-xl font-bold text-[#16302B]">{title}</h3>
      {description && <p className="text-sm text-[#526B65] mt-2 leading-relaxed font-normal">{description}</p>}
      {action && <div className="mt-6 flex justify-center">{action}</div>}
    </div>
  );
}
