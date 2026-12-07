import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AdminLayout } from "../../app/layouts/AdminLayout";
import { changePassword, confirmEmailChange, deleteAvatar, getCurrentUser, requestEmailChange, updateCurrentUser, uploadAvatar } from "../../features/users";
import { Icon } from "../../shared/components/Icon";
import { LogoutConfirmDialog } from "../../shared/components/LogoutConfirmDialog/LogoutConfirmDialog";
import { apiClient } from "../../shared/lib/axios";
import { useAuthStore } from "../../shared/lib/authStore";
import { queryClient } from "../../shared/lib/queryClient";
import styles from "./AdminAccountPage.module.scss";

function errorMessage(error: unknown, fallback: string) {
  if (typeof error === "object" && error !== null && "response" in error) {
    const detail = (error as { response?: { data?: { detail?: unknown } } }).response?.data?.detail;
    if (typeof detail === "string") return detail;
    if (Array.isArray(detail) && typeof detail[0]?.msg === "string") return detail[0].msg;
  }
  return error instanceof Error ? error.message : fallback;
}

function initials(firstName: string, lastName: string) {
  return `${firstName.trim().charAt(0)}${lastName.trim().charAt(0)}`.trim().toLocaleUpperCase("fr") || "A";
}

export function AdminAccountPage() {
  const client = useQueryClient();
  const avatarRef = useRef<HTMLInputElement>(null);
  const clearAccessToken = useAuthStore((state) => state.clearAccessToken);
  const userQuery = useQuery({ queryKey: ["users", "me"], queryFn: getCurrentUser });
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [emailPassword, setEmailPassword] = useState("");
  const [emailCode, setEmailCode] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [profileMessage, setProfileMessage] = useState("");
  const [emailMessage, setEmailMessage] = useState("");
  const [passwordMessage, setPasswordMessage] = useState("");
  const [avatarMessage, setAvatarMessage] = useState("");
  const [error, setError] = useState("");
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    if (!userQuery.data) return;
    setFirstName(userQuery.data.first_name ?? "");
    setLastName(userQuery.data.name ?? "");
    setNewEmail(userQuery.data.pending_email ?? "");
  }, [userQuery.data]);

  const profileMutation = useMutation({
    mutationFn: () => updateCurrentUser({ first_name: firstName.trim() || null, name: lastName.trim() || null }),
    onSuccess: (user) => { client.setQueryData(["users", "me"], user); setProfileMessage("Informations enregistrées."); },
    onError: (e) => setProfileMessage(errorMessage(e, "Impossible d’enregistrer les informations.")),
  });
  const avatarMutation = useMutation({
    mutationFn: uploadAvatar,
    onSuccess: (user) => { client.setQueryData(["users", "me"], user); setAvatarMessage("Photo de profil mise à jour."); },
    onError: (e) => setAvatarMessage(errorMessage(e, "Impossible de charger cette photo.")),
  });
  const deleteAvatarMutation = useMutation({
    mutationFn: deleteAvatar,
    onSuccess: () => { client.setQueryData(["users", "me"], (user: Awaited<ReturnType<typeof getCurrentUser>> | undefined) => user ? { ...user, avatar_url: null } : user); setAvatarMessage("Photo de profil supprimée."); },
    onError: (e) => setAvatarMessage(errorMessage(e, "Impossible de supprimer la photo.")),
  });
  const emailMutation = useMutation({
    mutationFn: requestEmailChange,
    onSuccess: (user) => { client.setQueryData(["users", "me"], user); setEmailMessage(`Un code de vérification a été envoyé à ${user.pending_email ?? newEmail}.`); setEmailCode(""); },
    onError: (e) => setEmailMessage(errorMessage(e, "Impossible d’envoyer le code de vérification.")),
  });
  const emailConfirmMutation = useMutation({
    mutationFn: confirmEmailChange,
    onSuccess: (user) => { client.setQueryData(["users", "me"], user); setEmailPassword(""); setEmailCode(""); setNewEmail(""); setEmailMessage("Adresse e-mail modifiée."); },
    onError: (e) => setEmailMessage(errorMessage(e, "Le code n’a pas pu être confirmé.")),
  });
  const passwordMutation = useMutation({
    mutationFn: changePassword,
    onSuccess: () => { setCurrentPassword(""); setNewPassword(""); setConfirmPassword(""); setPasswordMessage("Mot de passe mis à jour."); },
    onError: (e) => setPasswordMessage(errorMessage(e, "Impossible de modifier le mot de passe.")),
  });

  const user = userQuery.data;
  const initialsLabel = initials(firstName, lastName);

  const chooseAvatar = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) { setAvatarMessage("Choisissez une image JPEG, PNG ou WebP."); return; }
    if (file.size > 2 * 1024 * 1024) { setAvatarMessage("La photo ne doit pas dépasser 2 Mo."); return; }
    setAvatarMessage("");
    avatarMutation.mutate(file);
  };

  const submitEmail = (event: FormEvent) => {
    event.preventDefault();
    setEmailMessage("");
    if (!newEmail.trim() || !emailPassword) { setEmailMessage("Renseignez la nouvelle adresse et votre mot de passe actuel."); return; }
    emailMutation.mutate({ new_email: newEmail.trim(), current_password: emailPassword });
  };

  const submitPassword = (event: FormEvent) => {
    event.preventDefault();
    setPasswordMessage("");
    if (!currentPassword || !newPassword || !confirmPassword) { setPasswordMessage("Renseignez les trois champs du mot de passe."); return; }
    if (newPassword.length < 8) { setPasswordMessage("Le nouveau mot de passe doit contenir au moins 8 caractères."); return; }
    if (newPassword !== confirmPassword) { setPasswordMessage("La confirmation ne correspond pas au nouveau mot de passe."); return; }
    passwordMutation.mutate({ current_password: currentPassword, new_password: newPassword });
  };

  const logout = async () => {
    setLoggingOut(true);
    try {
      await apiClient.post("api/v1/auth/logout");
      queryClient.clear();
      clearAccessToken();
      window.location.assign("/login");
    } catch {
      setError("Déconnexion impossible. Vérifiez votre connexion puis réessayez.");
      setLogoutOpen(false);
    } finally { setLoggingOut(false); }
  };

  return <AdminLayout activeSection="account">
    <div className={styles.page}>
      <div className={styles.headingRow}><div><h1>Compte admin</h1><p>Vos informations, votre mot de passe et la sécurité de votre accès.</p></div></div>
      {userQuery.isLoading ? <div className={styles.state}>Chargement du compte…</div> : null}
      {userQuery.isError ? <div className={styles.state} role="alert">Impossible de charger le compte. <button type="button" onClick={() => void userQuery.refetch()}>Réessayer</button></div> : null}
      {user ? <div className={styles.content}>
        <section className={styles.card} aria-labelledby="account-information-title">
          <h2 id="account-information-title">Informations</h2>
          <div className={styles.avatarRow}>
            {user.avatar_url ? <img className={styles.avatar} src={user.avatar_url} alt="Photo du compte" /> : <span className={styles.avatarFallback}>{initialsLabel}</span>}
            <div className={styles.avatarActions}>
              <input ref={avatarRef} className={styles.visuallyHidden} type="file" accept="image/jpeg,image/png,image/webp" onChange={chooseAvatar} aria-label="Choisir une photo de profil" />
              <button type="button" className={styles.smallButton} disabled={avatarMutation.isPending || deleteAvatarMutation.isPending} onClick={() => avatarRef.current?.click()}>{avatarMutation.isPending ? "Envoi…" : "Changer la photo"}</button>
              {user.avatar_url ? <button type="button" className={styles.smallButton} disabled={avatarMutation.isPending || deleteAvatarMutation.isPending} onClick={() => deleteAvatarMutation.mutate()}>Supprimer la photo</button> : null}
              <small>JPEG, PNG ou WebP · 2 Mo maximum</small>
              {avatarMessage ? <span className={styles.feedback} role="status">{avatarMessage}</span> : null}
            </div>
          </div>
          <form onSubmit={(event) => { event.preventDefault(); setProfileMessage(""); profileMutation.mutate(); }}>
            <div className={styles.threeColumns}>
              <div className={styles.field}><label htmlFor="admin-account-last">Nom</label><input id="admin-account-last" value={lastName} onChange={(event) => setLastName(event.target.value)} /></div>
              <div className={styles.field}><label htmlFor="admin-account-first">Prénom</label><input id="admin-account-first" value={firstName} onChange={(event) => setFirstName(event.target.value)} /></div>
              <div className={styles.field}><label htmlFor="admin-account-email">Adresse e-mail</label><input id="admin-account-email" value={user.email} readOnly /><small>Adresse utilisée pour vous connecter.</small></div>
            </div>
            <div className={styles.formActions}><button className={styles.primaryButton} type="submit" disabled={profileMutation.isPending}>{profileMutation.isPending ? "Enregistrement…" : "Enregistrer les informations"}</button></div>
            {profileMessage ? <p className={styles.feedback} role="status">{profileMessage}</p> : null}
          </form>
          <form className={styles.emailPanel} onSubmit={submitEmail}>
            <h3>Changer l’adresse e-mail</h3>
            <p>Un code à usage unique sera envoyé à la nouvelle adresse pour confirmer le changement.</p>
            <div className={styles.twoColumns}>
              <div className={styles.field}><label htmlFor="admin-new-email">Nouvelle adresse e-mail</label><input id="admin-new-email" type="email" autoComplete="email" value={newEmail} onChange={(event) => setNewEmail(event.target.value)} /></div>
              <div className={styles.field}><label htmlFor="admin-email-password">Mot de passe actuel</label><input id="admin-email-password" type="password" autoComplete="current-password" value={emailPassword} onChange={(event) => setEmailPassword(event.target.value)} /></div>
            </div>
            <button className={styles.outlineButton} type="submit" disabled={emailMutation.isPending}>{emailMutation.isPending ? "Envoi…" : user.pending_email ? "Renvoyer le code de vérification" : "Envoyer le code de vérification"}</button>
            {user.pending_email ? <div className={styles.confirmRow}><div className={styles.field}><label htmlFor="admin-email-code">Code de vérification envoyé à {user.pending_email}</label><input id="admin-email-code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={emailCode} onChange={(event) => setEmailCode(event.target.value.replace(/\D/g, "").slice(0, 6))} /></div><button className={styles.primaryButton} type="button" disabled={emailConfirmMutation.isPending || emailCode.length !== 6} onClick={() => emailConfirmMutation.mutate({ otp_code: emailCode })}>{emailConfirmMutation.isPending ? "Confirmation…" : "Confirmer l’adresse"}</button></div> : null}
            {emailMessage ? <p className={styles.feedback} role="status">{emailMessage}</p> : null}
          </form>
        </section>

        <div className={styles.lowerGrid}>
          <section className={styles.card} aria-labelledby="admin-password-title">
            <h2 id="admin-password-title">Mot de passe</h2>
            <form className={styles.stackedForm} onSubmit={submitPassword}>
              <div className={styles.field}><label htmlFor="admin-current-password">Mot de passe actuel</label><input id="admin-current-password" type="password" autoComplete="current-password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} /></div>
              <div className={styles.field}><label htmlFor="admin-new-password">Nouveau mot de passe</label><input id="admin-new-password" type="password" autoComplete="new-password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} /><small>8 caractères minimum.</small></div>
              <div className={styles.field}><label htmlFor="admin-confirm-password">Confirmer le nouveau mot de passe</label><input id="admin-confirm-password" type="password" autoComplete="new-password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} /></div>
              {passwordMessage ? <p className={styles.feedback} role="status">{passwordMessage}</p> : null}
              <button className={styles.primaryButton} type="submit" disabled={passwordMutation.isPending}>{passwordMutation.isPending ? "Mise à jour…" : "Mettre à jour le mot de passe"}</button>
            </form>
          </section>

          <section className={styles.card} aria-labelledby="admin-security-title">
            <h2 id="admin-security-title">Sécurité</h2>
            <div className={styles.settingRow}><div><strong>Authentification à deux facteurs</strong><span>Demande un code supplémentaire à chaque connexion.</span><small>Cette option n’est pas encore disponible côté serveur.</small></div><label className={styles.switch} title="Fonctionnalité non disponible"><input type="checkbox" disabled aria-label="Authentification à deux facteurs" /><i /></label></div>
            <div className={styles.settingRow}><div><strong>Session actuelle</strong><span>Session active sur cet appareil.</span></div><span className={styles.status}>En cours</span></div>
            <div className={styles.settingRow}><div><strong>Autres appareils</strong><span>Déconnectez-vous partout sauf ici si vous suspectez un accès non autorisé.</span><small>La gestion des sessions multiples n’est pas encore disponible côté serveur.</small></div><button type="button" className={styles.smallButton} disabled title="Fonctionnalité non disponible">Tout déconnecter</button></div>
          </section>
        </div>

        <div className={styles.bottomActions}><button type="button" className={styles.logoutButton} onClick={() => setLogoutOpen(true)}><Icon name="logout" />Se déconnecter</button></div>
        {error ? <p className={styles.error} role="alert">{error}</p> : null}
      </div> : null}
    </div>
    <LogoutConfirmDialog open={logoutOpen} isLoading={loggingOut} onConfirm={() => void logout()} onCancel={() => setLogoutOpen(false)} />
  </AdminLayout>;
}
