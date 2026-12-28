import { Routes, Route } from 'react-router-dom'
import HomePage from './pages/HomePage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import CartPage from './pages/CartPage.jsx'
import CategoriaPage from './pages/CategoriaPage.jsx'
import CheckoutPage from './pages/CheckoutPage.jsx'
import UsuarioPage from './pages/UsuarioPage.jsx'
import FarmaciaPage from './pages/FarmaciaPage.jsx'
import AdminPage from './pages/AdminPage.jsx'
import NotificacoesPage from './pages/NotificacoesPage.jsx'
import ProductPage from './pages/ProductPage.jsx'
import SuperadminPage from './pages/SuperadminPage.jsx'
import RotaProtegida from './components/RotaProtegida.jsx'

function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/carrinho" element={<CartPage />} />
      <Route path="/categoria" element={<CategoriaPage />} />
      <Route path="/checkout" element={<RotaProtegida tipo="consumidor"><CheckoutPage /></RotaProtegida>} />
      <Route path="/perfil" element={<RotaProtegida tipo="consumidor"><UsuarioPage /></RotaProtegida>} />
      <Route path="/farmacia" element={<FarmaciaPage />} />
      <Route path="/admin" element={<RotaProtegida tipo="farmacia"><AdminPage /></RotaProtegida>} />
      <Route path="/superadmin" element={<RotaProtegida tipo="superadmin"><SuperadminPage /></RotaProtegida>} />
      <Route path="/notificacoes" element={<NotificacoesPage />} />
      <Route path="/produto" element={<ProductPage />} />
    </Routes>
  )
}

export default App
