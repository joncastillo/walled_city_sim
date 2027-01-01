"""Manual comparisons of individual proposed rooms. All remain unverified."""
from hashlib import sha256
import json

# Bind these readings to the proposals examined, including the range of heights.
CHECKED = "6f3bb89a767b8aa1c6e404184f530381a4a074b7b191f72803bdcabf3c5b122e"
NOTES = {
    "back-10-19":("overlap","The red-brown strip ends in front of a pale wall. The proposal falls on the wall in Cobb."),
    "back-11-9":("offset","The long striped roof left of the mark in both views extends far beyond this small outline."),
    "back-14-16":("overlap","The low grey roof has a dark recess behind it. The front and rear walls do not meet at the mark."),
    "back-18a":("lead","Look for the small flat cap above the projecting white window bay in Cobb. Check its depth from another face."),
    "back-26-20":("overlap","Several short returns interrupt the open deck. The nearest light wall has no matching roof corner."),
    "back-31":("offset","The box left of the dark strip in Cobb could be the same one seen over Back 37-35. Do not count twice."),
    "back-37-35":("lead","The dark projecting roof with light side wall recurs above the front windows. Separate it from the Back 31 projection."),
    "back-56":("open","The smooth top above the white corner has no distinct wall under the proposed cap."),
    "km-42-rear":("masked","The proposed room falls inside the exclusion mask in every view. A different sightline is needed."),
    "lung-chun-100":("lead","The pale return by the notch in Cobb needs another wall corner. Check it against the raised volume behind the terrace."),
    "lung-chun-102a":("overlap","The mark lands high on the rear wall in Cobb. A thin roof crosses the foreground at a lower level."),
    "lung-chun-122-120":("offset","A broad light roof ends at a cluttered strip. Its edge and the small box do not align."),
    "lung-chun-132":("overlap","A recessed strip beside the bright long eave hides the back edge of the deck."),
    "lung-chun-146-140":("lead","A darker raised rectangle beside the outer edge has a light return in Cobb. Check the side face and base."),
    "lung-chun-94-92":("overlap","The projection falls between the rear windows and the lower roof. Aerials at this address do not locate a room."),
    "nb-01":("open","A light patch on the deck in Cobb has no resolved raised face or return."),
    "nb-09":("masked","The mask covers the suggested cap and the comparison angle. No independent wall edge."),
    "nb-10":("masked","A small gap at the mask edge leaves only a strip of the rear roof visible in Cobb."),
    "north-12":("overlap","The tall bright facade cuts across the footprint in both views. Resolve the lower deck first."),
    "north-14-13":("masked","The upper corner is close to the mask. The white strip in Lambot cannot be paired across views."),
    "north-15":("masked","The light wall at the edge of Lambot cannot be checked from the masked southwest side."),
    "north-16-14":("offset","A longer low grey volume runs across both sides of the proposed outline. Check its eave before dividing it."),
    "north-20":("lead","The short wall under the darker end of the roof may belong to a raised box. Verify the join with the long light roof."),
    "tai-chang-11-9":("overlap","Small dark caps on several different levels overlap at the bend of the neighbouring long roof."),
    "tai-chang-24":("overlap","The mark lands in front of windows at the back of a reddish lower roof. No free-standing return."),
    "tai-chang-26-25":("overlap","The broad roof above the windows projects across the marked corner. Verify which wall supports it."),
    "tai-chang-7-5":("offset","The prominent bright room lies to the right of the proposed spot in Cobb and has a longer return."),
    "tai-chang-8":("offset","The long low roof above a row of windows continues beyond that outline. Keep the two volumes separate."),
    "tt-12-10":("overlap","The small cap on the rear lip overlaps the estate behind. Neither end wall is clear."),
    "tt-38-36":("overlap","The estate and a dark curved roof fill the background here. Resolve the correct deck before tracing."),
    "tt-42":("overlap","The same dark roof crosses the neighbouring projection. The foreground ledge lies lower in Cobb."),
    "tt-57":("masked","The projected cap is behind the mask in all available views."),
    "ttt-24":("open","Clutter occupies the long deck. No rectangular raised edge can be paired at this position."),
    "ttt-35-34":("overlap","The pale estate wall behind the roof projects into the candidate area. Check the adjoining red roof separately."),
    "ttt-39":("overlap","The flat white facade in Lambot lies well in front of the estate. The dark cap in Cobb lacks a second visible side."),
    "west-10a":("overlap","The bright facade and balcony strip behind the dark roof occupy the projected space."),
    "west-11-7":("offset","A long raised row of windows spans the bright ledge. The small footprint at its end has no separate return."),
    "west-15":("lead","A short pale cap stands above a darker upright wall near the central gap. Check both ends from the other side."),
    "west-16":("overlap","The projection also crosses the long bright roof near West 11-7. Its ends cannot be divided here."),
    "west-22-20":("overlap","Deep shadow beside a small pale box hides the support at the near corner."),
    "west-26-rear":("offset","A low rectangular cap left of the outline connects to a wider roof. Compare the terrace on West 27-26 before assigning it."),
    "west-31c":("lead","The rusty small cap by the left edge of the long terrace needs a wall and a sill. Check against West 11-7."),
    "west-38-1":("open","The flat grey surface above the white corner gives no second edge for a raised roof here."),
    "west-49-43":("offset","A long red sheet roof ends next to a grey deck. The proposed room straddles the joint."),
    "west-ii":("overlap","The projection lands along the bright balcony edge. Reconcile the long roof behind the deck first."),
    "west-iia":("overlap","The far white wall projects over the near dark surface. No separate cap can be isolated."),
    "west-inner-3":("open","The low grey slab near a pale wall has no resolved small raised room above it."),
    "yi-hok":("offset","The open long roof has a clear raised structure nearer the middle. Its visible walls do not line up with this end mark."),
    "yi-hok-west-13":("overlap","A corner beside the higher open deck is in shade. The top edge continues onto a larger roof."),
}


def checked(model,huts):
    geometry = [[k,model.buildings[k].lo,model.buildings[k].hi,r["at"],r["size"],r["turn"],r["rise"],r["y"]]
                for k,r in sorted(huts.items())]
    if huts.keys()!=NOTES.keys() or sha256(json.dumps(geometry).encode()).hexdigest()!=CHECKED:
        raise ValueError("Compare changed rooms and heights before reusing the roof readings")
