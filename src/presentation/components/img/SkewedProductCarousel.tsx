'use client';

import React, { useState, useEffect, useCallback } from 'react';

export interface ProductItem {
  id: string | number;
  name: string;
  price: string;
  image: string;
  category?: string;
}

interface SkewedProductCarouselProps {
  products: ProductItem[];
  autoPlay?: boolean;
  interval?: number;
  onSelectProduct?: (product: ProductItem) => void;
}

export default function SkewedProductCarousel({
  products,
  autoPlay = true,
  interval = 4000,
  onSelectProduct,
}: SkewedProductCarouselProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);

  const total = products.length;

  const handleNext = useCallback(() => {
    setActiveIndex((prev) => (prev + 1) % total);
  }, [total]);

  const handlePrev = () => {
    setActiveIndex((prev) => (prev - 1 + total) % total);
  };

  useEffect(() => {
    if (!autoPlay || isHovered || total <= 1) return;
    const timer = setInterval(handleNext, interval);
    return () => clearInterval(timer);
  }, [autoPlay, isHovered, interval, total, handleNext]);

  // Calcula la distancia circular más corta entre cada tarjeta y la central
  const getRelativeOffset = (index: number) => {
    let diff = index - activeIndex;
    if (diff > total / 2) diff -= total;
    if (diff < -total / 2) diff += total;
    return diff;
  };

  return (
    <div
      className="relative flex w-full flex-col items-center justify-center overflow-hidden bg-[#0a0a0a] py-16 text-white select-none"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Escenario con perspectiva 3D */}
      <div
        className="relative flex h-[430px] w-full max-w-6xl items-center justify-center"
        style={{ perspective: '1200px' }}
      >
        {products.map((product, index) => {
          const offset = getRelativeOffset(index);
          const absOffset = Math.abs(offset);

          // Ocultamos tarjetas que están muy lejos para mejorar rendimiento
          if (absOffset > 3) return null;

          const isCenter = offset === 0;

          // Cálculos de inclinación 3D, desplazamiento y escala
          const translateX = offset * 240; // Separación horizontal entre tarjetas
          const translateZ = isCenter ? 40 : -absOffset * 90; // Profundidad
          const rotateY = offset === 0 ? 0 : offset > 0 ? -32 : 32; // Ángulo hacia el centro
          const scale = isCenter ? 1 : Math.max(0.75, 1 - absOffset * 0.08);
          const opacity = absOffset === 3 ? 0.35 : isCenter ? 1 : 0.8;

          return (
            <div
              key={product.id}
              onClick={() => {
                if (isCenter && onSelectProduct) {
                  onSelectProduct(product);
                } else {
                  setActiveIndex(index);
                }
              }}
              className="group absolute h-[370px] w-[260px] cursor-pointer overflow-hidden rounded-2xl border border-white/10 bg-neutral-900 shadow-2xl transition-all duration-500 ease-out"
              style={{
                transform: `translateX(${translateX}px) translateZ(${translateZ}px) rotateY(${rotateY}deg) scale(${scale})`,
                zIndex: 20 - absOffset,
                opacity,
                transformStyle: 'preserve-3d',
              }}
            >
              {/* Imagen del producto */}
              <img
                src={product.image}
                alt={product.name}
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
              />

              {/* Gradiente oscuro inferior para legibilidad del texto */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent" />

              {/* Etiqueta opcional superior */}
              {product.category && (
                <span className="absolute top-3 left-3 rounded-full bg-black/60 px-3 py-1 text-xs font-medium text-neutral-200 backdrop-blur-md">
                  {product.category}
                </span>
              )}

              {/* Información del producto (Nombre + Precio) */}
              <div className="absolute right-0 bottom-0 left-0 p-5">
                <h3 className="truncate text-lg font-semibold tracking-tight text-white">
                  {product.name}
                </h3>
                <div className="mt-1 flex items-center justify-between">
                  <span className="text-base font-bold text-emerald-400">
                    {product.price}
                  </span>
                  {isCenter && (
                    <span className="rounded-lg bg-white px-3 py-1 text-xs font-semibold text-black transition-transform group-hover:scale-105">
                      Ver producto
                    </span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Controles inferiores (Flechas + Líneas indicadoras como en tu referencia) */}
      <div className="mt-8 flex items-center gap-4">
        <button
          onClick={handlePrev}
          aria-label="Anterior"
          className="flex h-8 w-8 items-center justify-center rounded-full text-neutral-400 transition hover:bg-white/10 hover:text-white"
        >
          ‹
        </button>

        <div className="flex items-center gap-2">
          {products.map((_, idx) => (
            <button
              key={idx}
              onClick={() => setActiveIndex(idx)}
              aria-label={`Ir al producto ${idx + 1}`}
              className={`h-[3px] rounded-full transition-all duration-300 ${
                idx === activeIndex
                  ? 'w-7 bg-white'
                  : 'w-4 bg-neutral-700 hover:bg-neutral-500'
              }`}
            />
          ))}
        </div>

        <button
          onClick={handleNext}
          aria-label="Siguiente"
          className="flex h-8 w-8 items-center justify-center rounded-full text-neutral-400 transition hover:bg-white/10 hover:text-white"
        >
          ›
        </button>
      </div>
    </div>
  );
}