import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { useAppDispatch, useAppSelector } from '../store/hooks'
import { fetchFavourites, removeFavourite } from '../store/slices/favouritesSlice'
import { asApiFailure } from '../api/client'

export default function FavouritesPage() {
  const { user } = useAuth()
  const dispatch = useAppDispatch()
  const favourites = useAppSelector(state => state.favourites.favourites)
  const loading = useAppSelector(state => state.favourites.loading)
  const [message, setMessage] = useState('')

  useEffect(() => {
    if (!user) return
    dispatch(fetchFavourites())
      .unwrap()
      .catch(err => setMessage(asApiFailure(err).message))
  }, [user, dispatch])

  async function handleRemove(id: number) {
    try {
      await dispatch(removeFavourite(id)).unwrap()
    } catch (err) {
      setMessage(asApiFailure(err).message)
    }
  }

  if (!user) {
    return (
      <section className="page narrow">
        <h1>Favourites</h1>
        <div className="card">
          <p className="muted">Please log in to see your saved recipes.</p>
        </div>
      </section>
    )
  }

  return (
    <section className="page">
      <h1>Favourites</h1>
      {loading && <p className="muted">Loading your saved recipes…</p>}
      {message && <p className="error">{message}</p>}
      {!loading && favourites.length === 0 && !message && (
        <div className="card">
          <p className="muted">
            Nothing saved yet — tap the heart on any recipe to keep it here.
          </p>
        </div>
      )}
      {!loading && favourites.length > 0 && (
        <div className="discover-grid">
          {favourites.map(item => (
            <div key={item.id} className="recipe-card">
              <Link to={`/recipes/${item.id}`} className="recipe-card-link">
                {item.imageUrl ? (
                  <img src={item.imageUrl} alt={item.title} />
                ) : (
                  <div className="recipe-card-placeholder">No image</div>
                )}
                <div className="recipe-card-body">
                  <h3>{item.title}</h3>
                  <p className="muted">
                    Saved {new Date(item.savedAt).toLocaleDateString()} —{' '}
                    {item.hasSnapshot
                      ? 'opens from your saved snapshot, no recipe service needed'
                      : 'opens the full recipe details'}
                  </p>
                </div>
              </Link>
              <button
                type="button"
                className="btn-danger remove-fav"
                onClick={() => handleRemove(item.id)}
              >
                Remove
              </button>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}
