import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Layers } from 'lucide-react';
import { MATERIAL_CATEGORIES } from '../../data/materials';
import { useShop } from '../../context/ShopContext';

export default function MaterialShowcase() {
  const { materials } = useShop();
  const activeMaterials = (materials || []).filter((m) => m.status !== 'Hidden');

  return (
    <section className="py-10 lg:py-14 bg-[#FAF7F2] border-b border-[#E6DFD5]/70">
      <div className="w-full px-4 sm:px-8 lg:px-12 xl:px-16">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 pb-4 border-b border-[#E6DFD5] gap-3">
          <div>
            <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.22em] text-[#8C5835]">
              <Layers className="w-3.5 h-3.5" />
              <span>Core Materials &amp; Craft</span>
            </div>
            <h2 className="font-serif text-2xl sm:text-4xl font-normal sm:font-medium text-[#1E1E1E] mt-1 tracking-tight">
              Explore by Wood &amp; Board Material
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-[#5C5855] max-w-md font-normal leading-relaxed">
            From kiln-seasoned solid Timber to precision MDF, natural Veneer, and marine-grade Ply—built for lasting interiors.
          </p>
        </div>

        {/* 4 Material Cards: 1. Timber, 2. MDF, 3. Veneer, 4. Ply */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
          {MATERIAL_CATEGORIES.map((section) => {
            const sectionItems = activeMaterials.filter((m) => m.category === section.id);
            const customImageItem = sectionItems.find((m) => m.image);
            const cardImage = customImageItem?.image || section.image;

            return (
              <div
                key={section.id}
                className="group flex flex-col bg-white rounded-2xl border border-[#E6DFD5] overflow-hidden hover:shadow-xl hover:border-[#8C5835]/50 transition-all duration-300"
              >
                {/* Material Photo */}
                <Link
                  to={`/shop?material=${encodeURIComponent(section.name)}`}
                  className="relative aspect-4/3 overflow-hidden bg-[#23140A] block"
                >
                  <img
                    src={cardImage}
                    alt={`${section.name} - ${section.badge}`}
                    loading="lazy"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
                    onError={(e) => {
                      if (e.currentTarget.src !== window.location.origin + section.image) {
                        e.currentTarget.src = section.image;
                      }
                    }}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent" />
                  <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-[#161413]/85 text-[#E6DFD5] border border-white/15 backdrop-blur-xs">
                    0{section.number} • {section.badge}
                  </span>
                  <h3 className="absolute bottom-3 left-3.5 right-3.5 font-serif text-xl sm:text-2xl font-bold text-white tracking-wide">
                    {section.name}
                  </h3>
                </Link>

                {/* Card Details */}
                <div className="p-4 sm:p-5 flex flex-col justify-between flex-1">
                  <div>
                    <p className="text-xs text-[#5C5855] leading-relaxed line-clamp-2">
                      {section.description}
                    </p>

                    {sectionItems.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mt-3">
                        {sectionItems.slice(0, 4).map((item) => (
                          <Link
                            key={item.id}
                            to={`/shop?material=${encodeURIComponent(item.name)}`}
                            className="text-[10px] font-medium text-[#8C5835] hover:text-white bg-[#FAF7F2] hover:bg-[#3B2213] px-2 py-0.5 rounded-md border border-[#E6DFD5] transition-colors"
                          >
                            {item.name}
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>

                  <Link
                    to={`/shop?material=${encodeURIComponent(section.name)}`}
                    className="mt-4 pt-3 border-t border-[#F3EFEA] flex items-center justify-between text-[11px] font-semibold tracking-wider uppercase text-[#8C5835] group-hover:text-[#3B2213] transition-colors"
                  >
                    <span>Explore {section.name}</span>
                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
