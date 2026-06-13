# EN-016: Enhanced Admin Events Dashboard

**Priority:** P1 - High (Core admin functionality)
**Estimated Time:** 2-3 hours
**Status:** Ready for Implementation
**Date:** March 19, 2026

---

## Overview

Enhance the `/admin/events` dashboard to show more useful event information and add event management capabilities (especially deletion).

**Current State:**
- Basic event list
- Limited information displayed

**Enhanced State:**
- Host information (who created it)
- Attendee count (how many guests)
- Event duration (how long it lasted)
- Delete functionality (host or admin can delete)
- Better filtering and sorting
- Event status indicators

---

## Features to Add

### **1. Enhanced Event Information Display:**
- 👤 **Host Name/Email** - Who created the event
- 👥 **Attendee Count** - Number of guests who RSVP'd
- ⏱️ **Event Duration** - How long the event lasted (based on start → end)
- 📸 **Photo Count** - Number of photos uploaded
- 💬 **Comment Count** - Number of live feed comments
- ⭐ **Review Count** - Number of reviews submitted
- 🤖 **AI Guest Count** - Number of invited AI personas

### **2. Delete Event Functionality:**
- 🗑️ **Delete Button** - For host or admin
- ⚠️ **Confirmation Modal** - "Are you sure? This will delete everything"
- 🔒 **Authorization** - Only host or admin can delete
- 🗂️ **Cascade Delete** - Removes all related data (reviews, guests, feed items, etc.)

### **3. Better Organization:**
- Status badges (upcoming, live, ended)
- Sort by date, status, attendee count
- Filter by status
- Search by event name
- Pagination for large lists

---

## Backend Implementation

**File: `backend/app/main.py`**

### **1. Enhanced Get Events Endpoint:**

```python
@app.get("/admin/events")
def get_admin_events(
    status: Optional[str] = None,  # Filter by status
    limit: int = 50,
    offset: int = 0,
    sort_by: str = "created_at",  # created_at, event_date, attendee_count
    sort_order: str = "desc",  # asc or desc
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)  # Can view own events
):
    """
    Get all events with enhanced information.
    Regular users see only their events, admins see all.
    """
    
    # Build base query
    query = db.query(models.Event)
    
    # Filter by user (unless admin)
    # Assuming you have an is_admin field or role system
    if not current_user.is_admin:
        query = query.filter(models.Event.host_id == current_user.id)
    
    # Filter by status if provided
    if status:
        query = query.filter(models.Event.status == status)
    
    # Apply sorting
    if sort_by == "created_at":
        order_col = models.Event.created_at
    elif sort_by == "event_date":
        order_col = models.Event.event_date
    elif sort_by == "attendee_count":
        # This requires a subquery or join
        order_col = models.Event.created_at  # Fallback for now
    else:
        order_col = models.Event.created_at
    
    if sort_order == "desc":
        query = query.order_by(order_col.desc())
    else:
        query = query.order_by(order_col.asc())
    
    # Get total count for pagination
    total_count = query.count()
    
    # Apply pagination
    events = query.offset(offset).limit(limit).all()
    
    # Enhance with calculated fields
    enhanced_events = []
    for event in events:
        # Count attendees (guests who RSVP'd)
        attendee_count = db.query(models.EventGuest).filter(
            models.EventGuest.event_id == event.id,
            models.EventGuest.rsvp_status == "attending"
        ).count()
        
        # Count photos
        photo_count = db.query(models.EventFeedItem).filter(
            models.EventFeedItem.event_id == event.id,
            models.EventFeedItem.item_type == "photo"
        ).count()
        
        # Count comments
        comment_count = db.query(models.EventFeedItem).filter(
            models.EventFeedItem.event_id == event.id,
            models.EventFeedItem.item_type == "comment"
        ).count()
        
        # Count reviews
        review_count = db.query(models.EventReview).filter(
            models.EventReview.event_id == event.id
        ).count()
        
        # Count AI guests
        ai_guest_count = db.query(models.EventAIGuest).filter(
            models.EventAIGuest.event_id == event.id
        ).count()
        
        # Calculate duration (if ended)
        duration_minutes = None
        if event.status == "ended" and event.started_at and event.ended_at:
            delta = event.ended_at - event.started_at
            duration_minutes = int(delta.total_seconds() / 60)
        
        # Get host info
        host = db.query(models.User).filter(
            models.User.id == event.host_id
        ).first()
        
        enhanced_events.append({
            "id": event.id,
            "event_name": event.event_name,
            "event_date": event.event_date,
            "status": event.status,
            "created_at": event.created_at,
            "started_at": event.started_at,
            "ended_at": event.ended_at,
            "duration_minutes": duration_minutes,
            
            # Host info
            "host": {
                "id": host.id,
                "email": host.email,
                "name": getattr(host, 'name', None)
            } if host else None,
            
            # Counts
            "attendee_count": attendee_count,
            "photo_count": photo_count,
            "comment_count": comment_count,
            "review_count": review_count,
            "ai_guest_count": ai_guest_count,
            
            # Permissions
            "can_delete": current_user.is_admin or event.host_id == current_user.id
        })
    
    return {
        "events": enhanced_events,
        "total_count": total_count,
        "limit": limit,
        "offset": offset
    }
```

---

### **2. Delete Event Endpoint:**

```python
@app.delete("/events/{event_id}")
def delete_event(
    event_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """
    Delete an event and all related data.
    Only the host or an admin can delete an event.
    """
    
    # Get the event
    event = db.query(models.Event).filter(
        models.Event.id == event_id
    ).first()
    
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    
    # Check authorization
    is_host = event.host_id == current_user.id
    is_admin = getattr(current_user, 'is_admin', False)
    
    if not is_host and not is_admin:
        raise HTTPException(
            status_code=403, 
            detail="Only the event host or admin can delete this event"
        )
    
    # Get counts before deletion (for response)
    guest_count = db.query(models.EventGuest).filter(
        models.EventGuest.event_id == event_id
    ).count()
    
    review_count = db.query(models.EventReview).filter(
        models.EventReview.event_id == event_id
    ).count()
    
    feed_item_count = db.query(models.EventFeedItem).filter(
        models.EventFeedItem.event_id == event_id
    ).count()
    
    # Delete all related data (cascade)
    # If you have proper cascade relationships in models, this should handle it
    # Otherwise, manually delete:
    
    # Delete reviews
    db.query(models.EventReview).filter(
        models.EventReview.event_id == event_id
    ).delete()
    
    # Delete guests
    db.query(models.EventGuest).filter(
        models.EventGuest.event_id == event_id
    ).delete()
    
    # Delete feed items
    db.query(models.EventFeedItem).filter(
        models.EventFeedItem.event_id == event_id
    ).delete()
    
    # Delete categories
    db.query(models.EventCategory).filter(
        models.EventCategory.event_id == event_id
    ).delete()
    
    # Delete AI guests
    db.query(models.EventAIGuest).filter(
        models.EventAIGuest.event_id == event_id
    ).delete()
    
    # Delete social submissions
    if hasattr(models, 'SocialSubmission'):
        db.query(models.SocialSubmission).filter(
            models.SocialSubmission.event_id == event_id
        ).delete()
    
    # Finally, delete the event itself
    db.delete(event)
    db.commit()
    
    return {
        "message": "Event deleted successfully",
        "deleted": {
            "event_id": event_id,
            "event_name": event.event_name,
            "guests": guest_count,
            "reviews": review_count,
            "feed_items": feed_item_count
        }
    }
```

---

### **3. Add Timestamps to Event Model (if not already present):**

**File: `backend/app/models.py`**

```python
class Event(Base):
    __tablename__ = "events"
    
    # ... existing fields ...
    
    created_at = Column(DateTime, default=datetime.utcnow)
    started_at = Column(DateTime, nullable=True)  # When status changed to "live"
    ended_at = Column(DateTime, nullable=True)    # When status changed to "ended"
```

**Migration:**
```sql
ALTER TABLE events ADD COLUMN started_at TIMESTAMP;
ALTER TABLE events ADD COLUMN ended_at TIMESTAMP;
```

---

### **4. Update Start/End Event Endpoints to Track Timestamps:**

```python
@app.post("/events/{event_id}/start")
def start_event(
    event_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    event = db.query(models.Event).filter(models.Event.id == event_id).first()
    
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    
    if event.host_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    event.status = "live"
    event.started_at = datetime.utcnow()  # Track when it started
    
    db.commit()
    db.refresh(event)
    
    return event


@app.post("/events/{event_id}/end")
def end_event(
    event_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    event = db.query(models.Event).filter(models.Event.id == event_id).first()
    
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    
    if event.host_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    event.status = "ended"
    event.ended_at = datetime.utcnow()  # Track when it ended
    
    # ... existing auto-review code ...
    
    db.commit()
    db.refresh(event)
    
    return event
```

---

## Frontend Implementation

**File: `frontend/app/admin/events/page.js`**

### **Complete Enhanced Admin Dashboard:**

```javascript
'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'

const API_URL = process.env.NEXT_PUBLIC_API_URL

export default function AdminEventsPage() {
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all') // all, upcoming, live, ended
  const [sortBy, setSortBy] = useState('created_at')
  const [sortOrder, setSortOrder] = useState('desc')
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [eventToDelete, setEventToDelete] = useState(null)
  const [deleting, setDeleting] = useState(false)
  
  useEffect(() => {
    fetchEvents()
  }, [filter, sortBy, sortOrder])
  
  const fetchEvents = async () => {
    setLoading(true)
    try {
      const token = localStorage.getItem('token')
      
      const params = new URLSearchParams()
      if (filter !== 'all') params.append('status', filter)
      params.append('sort_by', sortBy)
      params.append('sort_order', sortOrder)
      
      const response = await fetch(
        `${API_URL}/admin/events?${params.toString()}`,
        {
          headers: { 'Authorization': `Bearer ${token}` }
        }
      )
      
      if (response.ok) {
        const data = await response.json()
        setEvents(data.events || [])
      } else {
        console.error('Failed to fetch events')
      }
    } catch (err) {
      console.error('Error fetching events:', err)
    } finally {
      setLoading(false)
    }
  }
  
  const handleDeleteClick = (event) => {
    setEventToDelete(event)
    setShowDeleteModal(true)
  }
  
  const confirmDelete = async () => {
    if (!eventToDelete) return
    
    setDeleting(true)
    try {
      const token = localStorage.getItem('token')
      
      const response = await fetch(
        `${API_URL}/events/${eventToDelete.id}`,
        {
          method: 'DELETE',
          headers: { 'Authorization': `Bearer ${token}` }
        }
      )
      
      if (response.ok) {
        alert(`Event "${eventToDelete.event_name}" deleted successfully!`)
        setShowDeleteModal(false)
        setEventToDelete(null)
        fetchEvents() // Reload list
      } else {
        const error = await response.json()
        alert(`Failed to delete: ${error.detail || 'Unknown error'}`)
      }
    } catch (err) {
      console.error('Error deleting event:', err)
      alert('Error deleting event')
    } finally {
      setDeleting(false)
    }
  }
  
  const formatDuration = (minutes) => {
    if (!minutes) return 'N/A'
    const hours = Math.floor(minutes / 60)
    const mins = minutes % 60
    if (hours > 0) {
      return `${hours}h ${mins}m`
    }
    return `${mins}m`
  }
  
  const getStatusBadge = (status) => {
    const badges = {
      upcoming: 'bg-blue-100 text-blue-800',
      live: 'bg-green-100 text-green-800',
      ended: 'bg-gray-100 text-gray-800'
    }
    return badges[status] || badges.upcoming
  }
  
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto p-6">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Event Management
          </h1>
          <p className="text-gray-600">
            Manage all events and view detailed statistics
          </p>
        </div>
        
        {/* Filters & Sorting */}
        <div className="bg-white rounded-lg border border-gray-200 p-4 mb-6">
          <div className="flex flex-wrap gap-4 items-center">
            {/* Status Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Status
              </label>
              <select
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              >
                <option value="all">All Events</option>
                <option value="upcoming">Upcoming</option>
                <option value="live">Live</option>
                <option value="ended">Ended</option>
              </select>
            </div>
            
            {/* Sort By */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Sort By
              </label>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              >
                <option value="created_at">Created Date</option>
                <option value="event_date">Event Date</option>
              </select>
            </div>
            
            {/* Sort Order */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Order
              </label>
              <select
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              >
                <option value="desc">Newest First</option>
                <option value="asc">Oldest First</option>
              </select>
            </div>
            
            {/* Refresh */}
            <div className="ml-auto">
              <button
                onClick={fetchEvents}
                className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
              >
                Refresh
              </button>
            </div>
          </div>
        </div>
        
        {/* Events List */}
        {loading ? (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto"></div>
            <p className="mt-4 text-gray-600">Loading events...</p>
          </div>
        ) : events.length === 0 ? (
          <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
            <p className="text-gray-500 text-lg">No events found</p>
          </div>
        ) : (
          <div className="space-y-4">
            {events.map((event) => (
              <div
                key={event.id}
                className="bg-white rounded-lg border border-gray-200 p-6 hover:shadow-md transition-shadow"
              >
                {/* Header Row */}
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <Link
                        href={`/events/${event.id}`}
                        className="text-xl font-bold text-gray-900 hover:text-purple-600 transition-colors"
                      >
                        {event.event_name}
                      </Link>
                      <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusBadge(event.status)}`}>
                        {event.status.charAt(0).toUpperCase() + event.status.slice(1)}
                      </span>
                    </div>
                    
                    {/* Host Info */}
                    <div className="text-sm text-gray-600 mb-1">
                      👤 <span className="font-medium">Host:</span> {event.host?.email || 'Unknown'}
                    </div>
                    
                    {/* Event Date */}
                    <div className="text-sm text-gray-600">
                      📅 {new Date(event.event_date).toLocaleDateString('en-US', {
                        weekday: 'long',
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </div>
                  </div>
                  
                  {/* Action Buttons */}
                  <div className="flex gap-2">
                    <Link
                      href={`/events/${event.id}`}
                      className="px-4 py-2 bg-purple-100 text-purple-700 rounded-lg hover:bg-purple-200 transition-colors font-medium"
                    >
                      View
                    </Link>
                    {event.can_delete && (
                      <button
                        onClick={() => handleDeleteClick(event)}
                        className="px-4 py-2 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition-colors font-medium"
                      >
                        Delete
                      </button>
                    )}
                  </div>
                </div>
                
                {/* Stats Grid */}
                <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4 mt-4 pt-4 border-t border-gray-200">
                  {/* Attendees */}
                  <div className="text-center">
                    <div className="text-2xl font-bold text-gray-900">
                      {event.attendee_count}
                    </div>
                    <div className="text-xs text-gray-500">Attendees</div>
                  </div>
                  
                  {/* Photos */}
                  <div className="text-center">
                    <div className="text-2xl font-bold text-gray-900">
                      {event.photo_count}
                    </div>
                    <div className="text-xs text-gray-500">Photos</div>
                  </div>
                  
                  {/* Comments */}
                  <div className="text-center">
                    <div className="text-2xl font-bold text-gray-900">
                      {event.comment_count}
                    </div>
                    <div className="text-xs text-gray-500">Comments</div>
                  </div>
                  
                  {/* Reviews */}
                  <div className="text-center">
                    <div className="text-2xl font-bold text-gray-900">
                      {event.review_count}
                    </div>
                    <div className="text-xs text-gray-500">Reviews</div>
                  </div>
                  
                  {/* AI Guests */}
                  <div className="text-center">
                    <div className="text-2xl font-bold text-purple-600">
                      {event.ai_guest_count}
                    </div>
                    <div className="text-xs text-gray-500">AI Guests</div>
                  </div>
                  
                  {/* Duration */}
                  <div className="text-center">
                    <div className="text-2xl font-bold text-gray-900">
                      {formatDuration(event.duration_minutes)}
                    </div>
                    <div className="text-xs text-gray-500">Duration</div>
                  </div>
                  
                  {/* Created */}
                  <div className="text-center">
                    <div className="text-sm font-medium text-gray-900">
                      {new Date(event.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                    </div>
                    <div className="text-xs text-gray-500">Created</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
        
        {/* Delete Confirmation Modal */}
        {showDeleteModal && eventToDelete && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl max-w-md w-full p-6">
              <div className="text-center mb-6">
                <div className="mx-auto w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mb-4">
                  <svg className="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                  </svg>
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-2">
                  Delete Event?
                </h3>
                <p className="text-gray-600 mb-4">
                  Are you sure you want to delete <strong>"{eventToDelete.event_name}"</strong>?
                </p>
                <div className="bg-red-50 border border-red-200 rounded-lg p-3 mb-4">
                  <p className="text-sm text-red-800">
                    ⚠️ This will permanently delete:
                  </p>
                  <ul className="text-sm text-red-700 mt-2 space-y-1">
                    <li>• {eventToDelete.attendee_count} guest(s)</li>
                    <li>• {eventToDelete.review_count} review(s)</li>
                    <li>• {eventToDelete.photo_count} photo(s)</li>
                    <li>• {eventToDelete.comment_count} comment(s)</li>
                    <li>• All event data</li>
                  </ul>
                </div>
                <p className="text-sm text-gray-500">
                  This action cannot be undone.
                </p>
              </div>
              
              <div className="flex gap-3">
                <button
                  onClick={() => {
                    setShowDeleteModal(false)
                    setEventToDelete(null)
                  }}
                  disabled={deleting}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 font-medium rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  onClick={confirmDelete}
                  disabled={deleting}
                  className="flex-1 px-4 py-2 bg-red-600 text-white font-medium rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50"
                >
                  {deleting ? 'Deleting...' : 'Delete Event'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
```

---

## Testing

### **Test Enhanced Display:**
1. Create several test events with different data
2. Go to `/admin/events`
3. Verify all stats show correctly:
   - Host email
   - Attendee count
   - Photo/comment/review counts
   - AI guest count
   - Duration (for ended events)

### **Test Filtering:**
1. Filter by status (upcoming, live, ended)
2. Sort by date
3. Change sort order

### **Test Delete (as Host):**
1. Login as event host
2. Go to admin events
3. Click "Delete" on your event
4. Verify warning shows correct counts
5. Confirm deletion
6. Verify event and all related data removed

### **Test Delete (as Admin):**
1. Login as admin
2. Go to admin events
3. Should see all events
4. Can delete any event
5. Verify cascade delete works

### **Test Authorization:**
1. Login as regular user
2. Should only see own events
3. Can only delete own events
4. Cannot delete others' events

---

## Database Considerations

### **Ensure Cascade Delete Works:**

If not already set, update foreign key constraints:

```sql
-- Make sure foreign keys cascade on delete
ALTER TABLE event_guests 
  DROP CONSTRAINT IF EXISTS event_guests_event_id_fkey,
  ADD CONSTRAINT event_guests_event_id_fkey 
    FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE;

ALTER TABLE event_reviews 
  DROP CONSTRAINT IF EXISTS event_reviews_event_id_fkey,
  ADD CONSTRAINT event_reviews_event_id_fkey 
    FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE;

ALTER TABLE event_feed_items 
  DROP CONSTRAINT IF EXISTS event_feed_items_event_id_fkey,
  ADD CONSTRAINT event_feed_items_event_id_fkey 
    FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE;

ALTER TABLE event_categories 
  DROP CONSTRAINT IF EXISTS event_categories_event_id_fkey,
  ADD CONSTRAINT event_categories_event_id_fkey 
    FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE;

ALTER TABLE event_ai_guests 
  DROP CONSTRAINT IF EXISTS event_ai_guests_event_id_fkey,
  ADD CONSTRAINT event_ai_guests_event_id_fkey 
    FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE;
```

---

## Success Criteria

After implementation:

✅ Admin dashboard shows host information  
✅ Attendee count displays correctly  
✅ Event duration calculates properly  
✅ Delete button appears for authorized users  
✅ Confirmation modal shows impact of deletion  
✅ Delete cascades to all related data  
✅ Authorization works (host or admin only)  
✅ Stats update in real-time  
✅ Filtering and sorting works  

---

## Time Estimate

**Backend:**
- Enhanced endpoint: 1 hour
- Delete endpoint: 30 min
- Timestamp tracking: 30 min

**Frontend:**
- Enhanced UI: 1 hour
- Delete modal: 30 min
- Testing: 30 min

**Total: 2.5-3 hours**

---

## Future Enhancements

**Could add later:**
- Export event data as CSV
- Bulk delete multiple events
- Archive instead of delete
- Event analytics (avg duration, avg attendees, etc.)
- Event duplication (clone event)
- Event templates

---

**This turns the admin dashboard from basic to actually useful for event management! 🎯**
