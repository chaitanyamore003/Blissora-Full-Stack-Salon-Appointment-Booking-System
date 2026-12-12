import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { api, getErrorInfo, parseValidationError } from "../../api/client.api";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import Button from "../../components/shared/Button";
import Card from "../../components/shared/Card";
import Input from "../../components/shared/Input";
import FormError from "../../components/auth/FormError";

function getSessionFailureMessage({ status, errorCode }) {
  if (errorCode === "USER_NOT_FOUND") {
    return "Your session is no longer valid. Please sign in again.";
  }

  if (
    status === 403 &&
    (errorCode === "ACCOUNT_INACTIVE" || errorCode === "ACCOUNT_DISABLED")
  ) {
    return "Your account has been deactivated.";
  }

  return null;
}

export default function ProfilePage() {
  const { user, setUser, logout } = useAuth();
  const { showToast } = useToast();

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [loadAttempt, setLoadAttempt] = useState(0);

  const submitLock = useRef(false);

  const {
    register,
    handleSubmit,
    setError,
    clearErrors,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm({
    defaultValues: {
      name: "",
      phone: "",
    },
  });

  useEffect(() => {
    const controller = new AbortController();

    async function loadProfile() {
      setLoading(true);
      setLoadError("");

      try {
        const response = await api.get("/users/me", {
          signal: controller.signal,
        });

        if (controller.signal.aborted) return;

        const me = response.data.data;

        setUser(me);
        reset({
          name: me.name ?? "",
          phone: me.phone ?? "",
        });
      } catch (error) {
        if (controller.signal.aborted) return;

        const info = getErrorInfo(error);
        const sessionMessage = getSessionFailureMessage(info);

        if (sessionMessage) {
          showToast(sessionMessage, "error");
          void logout();
          return;
        }

        // Token refresh and ordinary session failures remain in the API client.
        setLoadError(info.message);
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void loadProfile();

    return () => controller.abort();
  }, [loadAttempt, reset, setUser, showToast, logout]);

  async function onSubmit(values) {
    clearErrors("root");

    try {
      const response = await api.patch("/users/me", {
        name: values.name.trim(),
        phone: values.phone.trim(),
      });

      const me = response.data.data;

      setUser(me);
      reset({
        name: me.name ?? "",
        phone: me.phone ?? "",
      });

      showToast("Profile updated successfully.", "success");
    } catch (error) {
      const info = getErrorInfo(error);
      const sessionMessage = getSessionFailureMessage(info);

      if (sessionMessage) {
        showToast(sessionMessage, "error");
        void logout();
        return;
      }

      if (info.errorCode === "VALIDATION_ERROR") {
        const { fields, formError } = parseValidationError(info.message);
        const entries = Object.entries(fields);
        const formMessages = formError ? [formError] : [];

        for (const [field, message] of entries) {
          if (field === "name" || field === "phone") {
            setError(field, {
              type: "server",
              message,
            });
          } else {
            formMessages.push(message);
          }
        }

        if (formMessages.length || entries.length === 0) {
          setError("root", {
            type: "server",
            message: formMessages.join(" ") || info.message,
          });
        }

        return;
      }

      setError("root", {
        type: "server",
        message: info.message,
      });
    }
  }

  async function submitProfile(event) {
    event.preventDefault();

    // Lock before validation to prevent overlapping submissions.
    if (submitLock.current || !isDirty) return;

    submitLock.current = true;

    try {
      await handleSubmit(onSubmit)(event);
    } finally {
      submitLock.current = false;
    }
  }

  return (
    <section
      aria-labelledby="profile-title"
      className="flex min-w-0 flex-col gap-6"
    >
      <header className="flex flex-col gap-2">
        <h1
          id="profile-title"
          className="
            font-display !text-2xl !font-bold
            !leading-tight !tracking-tight
            text-ink sm:!text-3xl
          "
        >
          Profile
        </h1>

        <p className="text-sm leading-6 text-muted">
          Keep your personal and contact details up to date.
        </p>
      </header>

      <Card
        className="
          rounded-card border border-line
          bg-surface p-5 shadow-soft sm:p-6
        "
      >
        {loading ? (
          <ProfileSkeleton />
        ) : loadError ? (
          <div className="flex flex-col items-start gap-4">
            <div className="flex flex-col gap-2">
              <h2
                className="
                  font-display !text-lg
                  !font-bold !tracking-tight text-ink
                "
              >
                We couldn’t load your profile
              </h2>

              <p role="alert" className="text-sm leading-6 text-muted">
                {loadError}
              </p>
            </div>

            <Button
              type="button"
              onClick={() => setLoadAttempt((attempt) => attempt + 1)}
            >
              Try again
            </Button>
          </div>
        ) : (
          <form
            onSubmit={submitProfile}
            className="flex flex-col gap-6"
            aria-busy={isSubmitting}
            noValidate
          >
            <fieldset
              disabled={isSubmitting}
              className="grid min-w-0 gap-5 sm:grid-cols-2"
            >
              <legend className="sr-only">Personal details</legend>

              <Input
                id="profile-name"
                label="Full name"
                type="text"
                autoComplete="name"
                placeholder="Your full name"
                aria-required="true"
                error={errors.name?.message}
                {...register("name", {
                  required: "Name is required.",
                  validate: (value) =>
                    value.trim().length > 0 || "Name is required.",
                })}
              />

              <Input
                id="profile-phone"
                label="Phone number"
                type="tel"
                autoComplete="tel"
                placeholder="Your phone number"
                hint="Optional."
                error={errors.phone?.message}
                {...register("phone")}
              />

              <div className="sm:col-span-2">
                <Input
                  id="profile-email"
                  label="Email address"
                  type="email"
                  autoComplete="email"
                  value={user?.email ?? ""}
                  hint="Your sign-in email cannot be changed here."
                  readOnly
                />
              </div>
            </fieldset>

            {errors.root?.message && (
              <FormError message={errors.root.message} />
            )}

            <div
              className="
                flex flex-wrap items-center justify-end
                gap-3 border-t border-line pt-5
              "
            >
              <button
                type="button"
                onClick={() => reset()}
                disabled={!isDirty || isSubmitting}
                className="
                  inline-flex min-h-[44px]
                  items-center justify-center
                  rounded-xl border border-line
                  bg-surface px-4 py-2.5
                  text-sm font-semibold text-muted
                  transition-colors
                  hover:bg-canvas hover:text-ink
                  focus-visible:ring-2
                  focus-visible:ring-brand
                  focus-visible:ring-offset-2
                  disabled:cursor-not-allowed disabled:opacity-50
                  motion-reduce:transition-none
                "
              >
                Discard changes
              </button>

              <Button
                type="submit"
                loading={isSubmitting}
                disabled={!isDirty || isSubmitting}
              >
                Save changes
              </Button>
            </div>
          </form>
        )}
      </Card>
    </section>
  );
}

function ProfileSkeleton() {
  return (
    <div role="status" aria-live="polite">
      <span className="sr-only">Loading your profile…</span>

      <div
        aria-hidden="true"
        className="
          flex animate-pulse flex-col gap-6
          motion-reduce:animate-none
        "
      >
        <div className="grid gap-5 sm:grid-cols-2">
          {[0, 1, 2].map((index) => (
            <div
              key={index}
              className={[
                "flex flex-col gap-2",
                index === 2 ? "sm:col-span-2" : "",
              ].join(" ")}
            >
              <div className="h-3 w-24 rounded bg-line" />
              <div className="h-12 rounded-xl bg-brand-soft" />
            </div>
          ))}
        </div>

        <div className="flex justify-end gap-3 border-t border-line pt-5">
          <div className="h-11 w-32 rounded-xl bg-brand-soft" />
          <div className="h-11 w-32 rounded-xl bg-brand-soft" />
        </div>
      </div>
    </div>
  );
}
