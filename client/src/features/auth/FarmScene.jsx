/** A decorative strand of marigold flowers and mango leaves. */
export function Toran() {
  return (
    <div aria-hidden="true" className="farm-toran">
      {Array.from({ length: 36 }, (_, i) => (
        <span key={i} className="farm-strand" style={{ "--d": `${(i % 7) * -0.4}s` }}>
          <i className="farm-leaf" />
          {i % 3 === 0 && (
            <>
              <i className="farm-genda" />
              <i className="farm-genda farm-genda-alt" />
            </>
          )}
        </span>
      ))}
    </div>
  );
}
