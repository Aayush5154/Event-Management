import { useCallback, useEffect, useState } from 'react';

import Alert from '../components/Alert.jsx';
import Button from '../components/Button.jsx';
import EmptyState from '../components/EmptyState.jsx';
import Field, { SelectField } from '../components/Field.jsx';
import Modal from '../components/Modal.jsx';
import PageLoader from '../components/PageLoader.jsx';
import { CATEGORIES } from '../constants.js';
import { eventsApi, getErrorMessage } from '../services/api.js';
import { formatCurrency, formatDateTime, toDateTimeInput } from '../utils/format.js';
import { eventImage } from '../utils/images.js';

const EMPTY_FORM = {
  name: '',
  eventCode: '',
  venue: '',
  category: 'concert',
  dateTime: '',
  ticketPrice: '',
  seatsAvailable: '',
};

const categoryOptions = CATEGORIES.map((category) => ({ value: category, label: category }));

/** Shared checks for create and edit. */
function validateEvent(values) {
  const errors = {};

  if (!values.name.trim()) {
    errors.name = 'Name is required';
  }

  if (!values.eventCode.trim()) {
    errors.eventCode = 'Event code is required';
  }

  if (!values.venue.trim()) {
    errors.venue = 'Venue is required';
  }

  if (!values.dateTime || Number.isNaN(new Date(values.dateTime).getTime())) {
    errors.dateTime = 'Choose a valid date and time';
  }

  const price = Number(values.ticketPrice);
  if (values.ticketPrice === '' || !Number.isFinite(price) || price < 0) {
    errors.ticketPrice = 'Price must be zero or more';
  }

  const seats = Number(values.seatsAvailable);
  if (values.seatsAvailable === '' || !Number.isInteger(seats) || seats < 0) {
    errors.seatsAvailable = 'Seats must be a whole number of zero or more';
  }

  return errors;
}

function toPayload(values) {
  return {
    name: values.name.trim(),
    eventCode: values.eventCode.trim().toUpperCase(),
    venue: values.venue.trim(),
    category: values.category,
    dateTime: new Date(values.dateTime).toISOString(),
    ticketPrice: Number(values.ticketPrice),
    seatsAvailable: Number(values.seatsAvailable),
  };
}

export default function AdminDashboard() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [form, setForm] = useState(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [creating, setCreating] = useState(false);

  const [editing, setEditing] = useState(null);
  const [editForm, setEditForm] = useState(EMPTY_FORM);
  const [editErrors, setEditErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const [seatsFor, setSeatsFor] = useState(null);
  const [seatsValue, setSeatsValue] = useState('10');
  const [seatsError, setSeatsError] = useState('');
  const [savingSeats, setSavingSeats] = useState(false);

  const [deletingId, setDeletingId] = useState(null);

  const loadEvents = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const data = await eventsApi.list({ page: 1, limit: 100 });
      setEvents(data.events);
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Could not load events'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  function updateForm(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function handleCreate(event) {
    event.preventDefault();
    setNotice('');
    setError('');

    const errors = validateEvent(form);
    setFormErrors(errors);

    if (Object.keys(errors).length > 0) {
      return;
    }

    setCreating(true);

    try {
      await eventsApi.create(toPayload(form));
      setNotice('Event created.');
      setForm(EMPTY_FORM);
      await loadEvents();
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Could not create the event'));
    } finally {
      setCreating(false);
    }
  }

  function openEdit(target) {
    setEditing(target);
    setEditErrors({});
    setEditForm({
      name: target.name,
      eventCode: target.eventCode,
      venue: target.venue,
      category: target.category,
      dateTime: toDateTimeInput(target.dateTime),
      ticketPrice: String(target.ticketPrice),
      seatsAvailable: String(target.seatsAvailable),
    });
  }

  async function handleUpdate(event) {
    event.preventDefault();
    setNotice('');
    setError('');

    const errors = validateEvent(editForm);
    setEditErrors(errors);

    if (Object.keys(errors).length > 0) {
      return;
    }

    setSaving(true);

    try {
      await eventsApi.update(editing.id, toPayload(editForm));
      setNotice('Event updated.');
      setEditing(null);
      await loadEvents();
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Could not update the event'));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(target) {
    const confirmed = window.confirm(`Delete "${target.name}"? This cannot be undone.`);

    if (!confirmed) {
      return;
    }

    setNotice('');
    setError('');
    setDeletingId(target.id);

    try {
      await eventsApi.remove(target.id);
      setNotice('Event deleted.');
      await loadEvents();
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Could not delete the event'));
    } finally {
      setDeletingId(null);
    }
  }

  async function handleAddSeats(event) {
    event.preventDefault();
    setSeatsError('');
    setNotice('');
    setError('');

    const seats = Number(seatsValue);

    if (!Number.isInteger(seats) || seats < 1) {
      setSeatsError('Enter a whole number of at least 1.');
      return;
    }

    setSavingSeats(true);

    try {
      await eventsApi.addSeats(seatsFor.id, seats);
      setNotice(`Added ${seats} seats to ${seatsFor.name}.`);
      setSeatsFor(null);
      setSeatsValue('10');
      await loadEvents();
    } catch (requestError) {
      setSeatsError(getErrorMessage(requestError, 'Could not add seats'));
    } finally {
      setSavingSeats(false);
    }
  }

  const totalSeats = events.reduce((sum, event) => sum + event.seatsAvailable, 0);
  const categories = new Set(events.map((event) => event.category)).size;

  return (
    <div className="space-y-8">
      <header className="flex flex-col gap-4 border-b border-line pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow">Administration</p>
          <h1 className="mt-2 font-display text-4xl text-ink sm:text-5xl">Admin dashboard</h1>
          <p className="mt-3 max-w-xl text-sm leading-6 text-muted">
            Publish events, revise their details, add seats or withdraw them from the programme.
          </p>
        </div>
        <Button variant="secondary" size="sm" onClick={loadEvents}>
          Refresh
        </Button>
      </header>

      <Alert type="error">{error}</Alert>
      <Alert type="success">{notice}</Alert>

      <section className="grid gap-4 sm:grid-cols-3">
        <div className="card p-5">
          <p className="meta-label">Published events</p>
          <p className="mt-2 font-display text-3xl text-ink">{loading ? '—' : events.length}</p>
        </div>
        <div className="card p-5">
          <p className="meta-label">Seats available</p>
          <p className="mt-2 font-display text-3xl text-ink">{loading ? '—' : totalSeats}</p>
        </div>
        <div className="card p-5">
          <p className="meta-label">Categories</p>
          <p className="mt-2 font-display text-3xl text-ink">{loading ? '—' : categories}</p>
        </div>
      </section>

      <section className="card p-5 sm:p-7">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-line pb-4">
          <h2 className="font-display text-2xl text-ink">Create an event</h2>
          <p className="text-xs text-muted">All fields are required.</p>
        </div>

        <form onSubmit={handleCreate} noValidate className="mt-5 grid gap-4 sm:grid-cols-2">
          <Field
            label="Name"
            name="name"
            value={form.name}
            onChange={(event) => updateForm('name', event.target.value)}
            error={formErrors.name}
          />
          <Field
            label="Event code"
            name="eventCode"
            placeholder="ROCK-001"
            value={form.eventCode}
            onChange={(event) => updateForm('eventCode', event.target.value)}
            error={formErrors.eventCode}
          />
          <Field
            label="Venue"
            name="venue"
            value={form.venue}
            onChange={(event) => updateForm('venue', event.target.value)}
            error={formErrors.venue}
          />
          <SelectField
            label="Category"
            name="category"
            options={categoryOptions}
            value={form.category}
            onChange={(event) => updateForm('category', event.target.value)}
            error={formErrors.category}
          />
          <Field
            label="Date and time"
            type="datetime-local"
            name="dateTime"
            value={form.dateTime}
            onChange={(event) => updateForm('dateTime', event.target.value)}
            error={formErrors.dateTime}
          />
          <div className="grid grid-cols-2 gap-4">
            <Field
              label="Ticket price"
              type="number"
              min="0"
              step="0.01"
              name="ticketPrice"
              value={form.ticketPrice}
              onChange={(event) => updateForm('ticketPrice', event.target.value)}
              error={formErrors.ticketPrice}
            />
            <Field
              label="Seats available"
              type="number"
              min="0"
              step="1"
              name="seatsAvailable"
              value={form.seatsAvailable}
              onChange={(event) => updateForm('seatsAvailable', event.target.value)}
              error={formErrors.seatsAvailable}
            />
          </div>
          <div className="flex items-end sm:col-span-2">
            <Button type="submit" loading={creating}>
              Create event
            </Button>
          </div>
        </form>
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between gap-3 border-b border-line pb-4">
          <h2 className="font-display text-2xl text-ink">Manage events</h2>
          <span className="text-xs uppercase tracking-[0.14em] text-muted">
            {events.length} listed
          </span>
        </div>

        {loading ? <PageLoader label="Loading events…" /> : null}

        {!loading && events.length === 0 ? (
          <EmptyState
            title="No events to manage"
            message="Create your first event with the form above."
          />
        ) : null}

        {!loading && events.length > 0 ? (
          <ul className="space-y-3">
            {events.map((event) => (
              <li key={event.id} className="card overflow-hidden">
                <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:p-5">
                  <div className="hidden h-16 w-24 shrink-0 overflow-hidden rounded-md bg-[#e9e4d8] sm:block">
                    <img
                      src={eventImage(event)}
                      alt=""
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display text-xl text-ink">{event.name}</h3>
                      <span className="rounded-sm border border-line bg-paper px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-soft">
                        {event.category}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-muted">
                      {event.eventCode} · {event.venue} · {formatDateTime(event.dateTime)}
                    </p>
                    <p className="mt-1 text-sm text-ink-soft">
                      {formatCurrency(event.ticketPrice)} · {event.seatsAvailable} seats available
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Button variant="secondary" size="sm" onClick={() => openEdit(event)}>
                      Edit
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        setSeatsFor(event);
                        setSeatsValue('10');
                        setSeatsError('');
                      }}
                    >
                      Add seats
                    </Button>
                    <Button
                      variant="danger"
                      size="sm"
                      loading={deletingId === event.id}
                      onClick={() => handleDelete(event)}
                    >
                      Delete
                    </Button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        ) : null}
      </section>

      {editing ? (
        <Modal title="Edit event" onClose={() => setEditing(null)}>
          <form onSubmit={handleUpdate} noValidate className="grid gap-4 sm:grid-cols-2">
            <Field
              label="Name"
              name="edit-name"
              value={editForm.name}
              onChange={(event) => setEditForm((current) => ({ ...current, name: event.target.value }))}
              error={editErrors.name}
            />
            <Field
              label="Event code"
              name="edit-eventCode"
              value={editForm.eventCode}
              onChange={(event) =>
                setEditForm((current) => ({ ...current, eventCode: event.target.value }))
              }
              error={editErrors.eventCode}
            />
            <Field
              label="Venue"
              name="edit-venue"
              value={editForm.venue}
              onChange={(event) =>
                setEditForm((current) => ({ ...current, venue: event.target.value }))
              }
              error={editErrors.venue}
            />
            <SelectField
              label="Category"
              name="edit-category"
              options={categoryOptions}
              value={editForm.category}
              onChange={(event) =>
                setEditForm((current) => ({ ...current, category: event.target.value }))
              }
            />
            <Field
              label="Date and time"
              type="datetime-local"
              name="edit-dateTime"
              value={editForm.dateTime}
              onChange={(event) =>
                setEditForm((current) => ({ ...current, dateTime: event.target.value }))
              }
              error={editErrors.dateTime}
            />
            <Field
              label="Ticket price"
              type="number"
              min="0"
              step="0.01"
              name="edit-ticketPrice"
              value={editForm.ticketPrice}
              onChange={(event) =>
                setEditForm((current) => ({ ...current, ticketPrice: event.target.value }))
              }
              error={editErrors.ticketPrice}
            />
            <Field
              label="Seats available"
              type="number"
              min="0"
              step="1"
              name="edit-seatsAvailable"
              value={editForm.seatsAvailable}
              onChange={(event) =>
                setEditForm((current) => ({ ...current, seatsAvailable: event.target.value }))
              }
              error={editErrors.seatsAvailable}
            />
            <div className="flex items-end gap-2 sm:col-span-2">
              <Button type="submit" loading={saving}>
                Save changes
              </Button>
              <Button type="button" variant="ghost" onClick={() => setEditing(null)}>
                Cancel
              </Button>
            </div>
          </form>
        </Modal>
      ) : null}

      {seatsFor ? (
        <Modal title="Add seats" onClose={() => setSeatsFor(null)}>
          <p className="text-sm leading-6 text-muted">
            Add seats to <span className="font-semibold text-ink">{seatsFor.name}</span>. It currently
            has {seatsFor.seatsAvailable} seats available.
          </p>
          <form onSubmit={handleAddSeats} noValidate className="mt-4 space-y-4">
            <Field
              label="Seats to add"
              type="number"
              min="1"
              step="1"
              name="seats"
              value={seatsValue}
              onChange={(event) => setSeatsValue(event.target.value)}
              error={seatsError}
            />
            <div className="flex gap-2">
              <Button type="submit" loading={savingSeats}>
                Add seats
              </Button>
              <Button type="button" variant="ghost" onClick={() => setSeatsFor(null)}>
                Cancel
              </Button>
            </div>
          </form>
        </Modal>
      ) : null}
    </div>
  );
}
