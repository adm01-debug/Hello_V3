export function FavoriteButton({ isFavorite, onClick }: any) {
  return <button onClick={onClick}>{isFavorite ? '★' : '☆'}</button>
}
