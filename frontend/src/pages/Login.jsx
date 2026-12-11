import PantallaAutenticacion from '../components/PantallaAutenticacion'

// /login y /registro comparten la misma pantalla; solo cambia el modo.
export default function Login() {
  return <PantallaAutenticacion modo="login" />
}
