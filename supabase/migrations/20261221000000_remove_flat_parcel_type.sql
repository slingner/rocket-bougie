-- FLAT isn't a documented parcel type in the Pitney Bowes 360 API, so profiles use envelope (LGENV) instead
update shipping_profiles set parcel_type = 'LGENV' where parcel_type = 'FLAT';
