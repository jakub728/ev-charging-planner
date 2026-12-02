
import { useCurrentUser } from "../../hooks/userHooks";

export default function Home() {
  const { data: user } = useCurrentUser();

  return user ? (
    <div>Witaj, {user.username}!</div>
  ) : (
    <div>Zaloguj się aby zarezerwować ładowarkę :)</div>
  );
}
